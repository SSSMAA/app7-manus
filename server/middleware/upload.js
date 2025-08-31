const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

/**
 * Middleware للتعامل مع رفع الملفات
 */
class UploadMiddleware {
  constructor() {
    // إعداد التخزين
    this.storage = multer.diskStorage({
      destination: async (req, file, cb) => {
        try {
          const uploadPath = this.getUploadPath(file.fieldname, req.user?.id);
          await fs.mkdir(uploadPath, { recursive: true });
          cb(null, uploadPath);
        } catch (error) {
          cb(error);
        }
      },
      filename: (req, file, cb) => {
        // إنشاء اسم ملف فريد مع الحفاظ على الامتداد
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        const baseName = path.basename(file.originalname, extension)
          .replace(/[^a-zA-Z0-9\u0600-\u06FF]/g, '_'); // السماح بالأحرف العربية
        const filename = `${baseName}_${uniqueSuffix}${extension}`;
        cb(null, filename);
      }
    });

    // فلتر أنواع الملفات
    this.fileFilter = (req, file, cb) => {
      try {
        const allowedTypes = this.getAllowedTypes(file.fieldname);
        const fileExtension = path.extname(file.originalname).toLowerCase();
        
        if (allowedTypes.includes(fileExtension)) {
          cb(null, true);
        } else {
          const error = new Error(`نوع الملف غير مدعوم. الأنواع المسموحة: ${allowedTypes.join(', ')}`);
          error.code = 'INVALID_FILE_TYPE';
          cb(error, false);
        }
      } catch (error) {
        cb(error, false);
      }
    };

    // إعداد multer الأساسي
    this.multerConfig = {
      storage: this.storage,
      fileFilter: this.fileFilter,
      limits: {
        fileSize: this.getMaxFileSize(),
        files: 10, // حد أقصى 10 ملفات
        fieldSize: 1024 * 1024, // 1MB للحقول النصية
      }
    };
  }

  /**
   * تحديد مسار الرفع حسب نوع الملف
   */
  getUploadPath(fieldname, userId = null) {
    const baseUploadPath = path.join(__dirname, '../uploads');
    
    const pathMap = {
      'student_photo': 'students/photos',
      'student_document': 'students/documents',
      'teacher_photo': 'teachers/photos',
      'teacher_document': 'teachers/documents',
      'receipt_file': 'payments/receipts',
      'expense_receipt': 'expenses/receipts',
      'profile_photo': 'users/photos',
      'marketing_material': 'marketing',
      'report_file': 'reports',
      'backup_file': 'backups',
      'import_file': 'imports',
      'export_file': 'exports',
      'general': 'general'
    };

    const subPath = pathMap[fieldname] || pathMap['general'];
    return path.join(baseUploadPath, subPath);
  }

  /**
   * تحديد الأنواع المسموحة حسب نوع الملف
   */
  getAllowedTypes(fieldname) {
    const typeMap = {
      'student_photo': ['.jpg', '.jpeg', '.png', '.webp'],
      'teacher_photo': ['.jpg', '.jpeg', '.png', '.webp'],
      'profile_photo': ['.jpg', '.jpeg', '.png', '.webp'],
      'student_document': ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'],
      'teacher_document': ['.pdf', '.doc', '.docx', '.jpg', '.jpeg', '.png'],
      'receipt_file': ['.jpg', '.jpeg', '.png', '.pdf'],
      'expense_receipt': ['.jpg', '.jpeg', '.png', '.pdf'],
      'marketing_material': ['.jpg', '.jpeg', '.png', '.pdf', '.mp4', '.mov', '.avi'],
      'report_file': ['.pdf', '.doc', '.docx', '.xlsx', '.xls'],
      'backup_file': ['.sql', '.zip', '.tar', '.gz'],
      'import_file': ['.csv', '.xlsx', '.xls', '.json'],
      'export_file': ['.csv', '.xlsx', '.pdf'],
      'general': ['.jpg', '.jpeg', '.png', '.pdf', '.doc', '.docx', '.txt']
    };

    return typeMap[fieldname] || typeMap['general'];
  }

  /**
   * تحديد الحد الأقصى لحجم الملف
   */
  getMaxFileSize() {
    const maxSize = process.env.MAX_FILE_SIZE;
    if (maxSize) {
      // تحويل من MB إلى bytes
      return parseInt(maxSize) * 1024 * 1024;
    }
    return 10 * 1024 * 1024; // 10MB افتراضي
  }

  /**
   * Middleware لرفع ملف واحد
   */
  single(fieldname) {
    const upload = multer(this.multerConfig);
    return (req, res, next) => {
      const uploadSingle = upload.single(fieldname);
      
      uploadSingle(req, res, (err) => {
        if (err) {
          return this.handleUploadError(err, res);
        }
        
        // التحقق من وجود الملف
        if (!req.file) {
          return res.status(400).json({
            success: false,
            error: 'لم يتم اختيار ملف'
          });
        }

        // إضافة معلومات إضافية للملف
        req.file.uploadPath = this.getUploadPath(fieldname, req.user?.id);
        req.file.relativeUrl = `/uploads/${path.relative(path.join(__dirname, '../uploads'), req.file.path)}`;
        
        next();
      });
    };
  }

  /**
   * Middleware لرفع ملفات متعددة
   */
  multiple(fieldname, maxCount = 5) {
    const upload = multer(this.multerConfig);
    return (req, res, next) => {
      const uploadMultiple = upload.array(fieldname, maxCount);
      
      uploadMultiple(req, res, (err) => {
        if (err) {
          return this.handleUploadError(err, res);
        }
        
        // التحقق من وجود الملفات
        if (!req.files || req.files.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'لم يتم اختيار ملفات'
          });
        }

        // إضافة معلومات إضافية للملفات
        req.files.forEach(file => {
          file.uploadPath = this.getUploadPath(fieldname, req.user?.id);
          file.relativeUrl = `/uploads/${path.relative(path.join(__dirname, '../uploads'), file.path)}`;
        });
        
        next();
      });
    };
  }

  /**
   * Middleware لرفع حقول متعددة
   */
  fields(fieldsConfig) {
    const upload = multer(this.multerConfig);
    return (req, res, next) => {
      const uploadFields = upload.fields(fieldsConfig);
      
      uploadFields(req, res, (err) => {
        if (err) {
          return this.handleUploadError(err, res);
        }
        
        // إضافة معلومات إضافية للملفات
        if (req.files) {
          Object.keys(req.files).forEach(fieldname => {
            req.files[fieldname].forEach(file => {
              file.uploadPath = this.getUploadPath(fieldname, req.user?.id);
              file.relativeUrl = `/uploads/${path.relative(path.join(__dirname, '../uploads'), file.path)}`;
            });
          });
        }
        
        next();
      });
    };
  }

  /**
   * معالجة أخطاء الرفع
   */
  handleUploadError(err, res) {
    console.error('خطأ في رفع الملف:', err);

    let errorMessage = 'فشل في رفع الملف';
    let statusCode = 400;

    if (err instanceof multer.MulterError) {
      switch (err.code) {
        case 'LIMIT_FILE_SIZE':
          errorMessage = `حجم الملف كبير جداً. الحد الأقصى: ${this.getMaxFileSize() / (1024 * 1024)}MB`;
          break;
        case 'LIMIT_FILE_COUNT':
          errorMessage = 'عدد الملفات كبير جداً';
          break;
        case 'LIMIT_UNEXPECTED_FILE':
          errorMessage = 'حقل الملف غير متوقع';
          break;
        case 'LIMIT_PART_COUNT':
          errorMessage = 'عدد أجزاء الطلب كبير جداً';
          break;
        case 'LIMIT_FIELD_KEY':
          errorMessage = 'اسم الحقل طويل جداً';
          break;
        case 'LIMIT_FIELD_VALUE':
          errorMessage = 'قيمة الحقل طويلة جداً';
          break;
        case 'LIMIT_FIELD_COUNT':
          errorMessage = 'عدد الحقول كبير جداً';
          break;
        default:
          errorMessage = err.message || errorMessage;
      }
    } else if (err.code === 'INVALID_FILE_TYPE') {
      errorMessage = err.message;
    } else if (err.code === 'ENOENT') {
      errorMessage = 'مجلد الرفع غير موجود';
      statusCode = 500;
    } else if (err.code === 'EACCES') {
      errorMessage = 'ليس لديك صلاحية للكتابة في مجلد الرفع';
      statusCode = 500;
    }

    return res.status(statusCode).json({
      success: false,
      error: errorMessage,
      code: err.code
    });
  }

  /**
   * Middleware للتحقق من مساحة التخزين
   */
  checkStorageSpace() {
    return async (req, res, next) => {
      try {
        const fs = require('fs');
        const uploadPath = path.join(__dirname, '../uploads');
        
        // التحقق من المساحة المتاحة (تنفيذ بسيط)
        const stats = fs.statSync(uploadPath);
        // يمكن إضافة منطق أكثر تعقيداً للتحقق من المساحة
        
        next();
      } catch (error) {
        console.error('خطأ في التحقق من مساحة التخزين:', error);
        next(); // المتابعة حتى لو فشل التحقق
      }
    };
  }

  /**
   * Middleware لتنظيف الملفات المؤقتة في حالة الخطأ
   */
  cleanupOnError() {
    return (err, req, res, next) => {
      // تنظيف الملفات المرفوعة في حالة حدوث خطأ
      if (req.file) {
        fs.unlink(req.file.path).catch(console.error);
      }
      
      if (req.files) {
        if (Array.isArray(req.files)) {
          req.files.forEach(file => {
            fs.unlink(file.path).catch(console.error);
          });
        } else {
          Object.values(req.files).flat().forEach(file => {
            fs.unlink(file.path).catch(console.error);
          });
        }
      }
      
      next(err);
    };
  }
}

// إنشاء instance واحد للاستخدام
const uploadMiddleware = new UploadMiddleware();

module.exports = {
  uploadMiddleware,
  single: (fieldname) => uploadMiddleware.single(fieldname),
  multiple: (fieldname, maxCount) => uploadMiddleware.multiple(fieldname, maxCount),
  fields: (fieldsConfig) => uploadMiddleware.fields(fieldsConfig),
  checkStorageSpace: () => uploadMiddleware.checkStorageSpace(),
  cleanupOnError: () => uploadMiddleware.cleanupOnError()
};

