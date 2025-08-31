const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const pool = require('../config/database');

class UploadController {
  constructor() {
    // إعداد multer للتعامل مع رفع الملفات
    this.storage = multer.diskStorage({
      destination: async (req, file, cb) => {
        try {
          const uploadPath = path.join(__dirname, '../uploads', this.getUploadFolder(file.fieldname));
          await fs.mkdir(uploadPath, { recursive: true });
          cb(null, uploadPath);
        } catch (error) {
          cb(error);
        }
      },
      filename: (req, file, cb) => {
        // إنشاء اسم ملف فريد
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        const extension = path.extname(file.originalname);
        const filename = `${file.fieldname}-${uniqueSuffix}${extension}`;
        cb(null, filename);
      }
    });

    // فلتر الملفات المسموحة
    this.fileFilter = (req, file, cb) => {
      const allowedTypes = this.getAllowedFileTypes(file.fieldname);
      const fileExtension = path.extname(file.originalname).toLowerCase();
      
      if (allowedTypes.includes(fileExtension)) {
        cb(null, true);
      } else {
        cb(new Error(`نوع الملف غير مدعوم. الأنواع المسموحة: ${allowedTypes.join(', ')}`), false);
      }
    };

    // إعداد multer
    this.upload = multer({
      storage: this.storage,
      fileFilter: this.fileFilter,
      limits: {
        fileSize: this.getMaxFileSize(), // 10MB
        files: 5 // حد أقصى 5 ملفات
      }
    });
  }

  // تحديد مجلد الرفع حسب نوع الملف
  getUploadFolder(fieldname) {
    const folderMap = {
      'student_photo': 'students/photos',
      'receipt_file': 'payments/receipts',
      'expense_receipt': 'expenses/receipts',
      'document': 'documents',
      'profile_photo': 'users/photos',
      'marketing_material': 'marketing',
      'report': 'reports'
    };
    return folderMap[fieldname] || 'general';
  }

  // تحديد الأنواع المسموحة حسب نوع الملف
  getAllowedFileTypes(fieldname) {
    const typeMap = {
      'student_photo': ['.jpg', '.jpeg', '.png'],
      'profile_photo': ['.jpg', '.jpeg', '.png'],
      'receipt_file': ['.jpg', '.jpeg', '.png', '.pdf'],
      'expense_receipt': ['.jpg', '.jpeg', '.png', '.pdf'],
      'document': ['.pdf', '.doc', '.docx', '.txt'],
      'marketing_material': ['.jpg', '.jpeg', '.png', '.pdf', '.mp4', '.mov'],
      'report': ['.pdf', '.doc', '.docx', '.xlsx']
    };
    return typeMap[fieldname] || ['.jpg', '.jpeg', '.png', '.pdf'];
  }

  // تحديد الحد الأقصى لحجم الملف
  getMaxFileSize() {
    return parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024; // 10MB
  }

  // رفع ملف واحد
  async uploadSingle(req, res) {
    try {
      const uploadSingle = this.upload.single('file');
      
      uploadSingle(req, res, async (err) => {
        if (err) {
          console.error('خطأ في رفع الملف:', err);
          return res.status(400).json({
            success: false,
            error: err.message || 'فشل في رفع الملف'
          });
        }

        if (!req.file) {
          return res.status(400).json({
            success: false,
            error: 'لم يتم اختيار ملف'
          });
        }

        // حفظ معلومات الملف في قاعدة البيانات
        const fileRecord = await this.saveFileRecord(req.file, req.user.id, req.body);

        res.json({
          success: true,
          message: 'تم رفع الملف بنجاح',
          data: {
            id: fileRecord.id,
            filename: req.file.filename,
            originalName: req.file.originalname,
            size: req.file.size,
            mimetype: req.file.mimetype,
            url: `/uploads/${this.getUploadFolder(req.file.fieldname)}/${req.file.filename}`,
            uploadedAt: fileRecord.created_at
          }
        });
      });
    } catch (error) {
      console.error('خطأ في رفع الملف:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // رفع ملفات متعددة
  async uploadMultiple(req, res) {
    try {
      const uploadMultiple = this.upload.array('files', 5);
      
      uploadMultiple(req, res, async (err) => {
        if (err) {
          console.error('خطأ في رفع الملفات:', err);
          return res.status(400).json({
            success: false,
            error: err.message || 'فشل في رفع الملفات'
          });
        }

        if (!req.files || req.files.length === 0) {
          return res.status(400).json({
            success: false,
            error: 'لم يتم اختيار ملفات'
          });
        }

        // حفظ معلومات الملفات في قاعدة البيانات
        const fileRecords = [];
        for (const file of req.files) {
          const fileRecord = await this.saveFileRecord(file, req.user.id, req.body);
          fileRecords.push({
            id: fileRecord.id,
            filename: file.filename,
            originalName: file.originalname,
            size: file.size,
            mimetype: file.mimetype,
            url: `/uploads/${this.getUploadFolder(file.fieldname)}/${file.filename}`,
            uploadedAt: fileRecord.created_at
          });
        }

        res.json({
          success: true,
          message: `تم رفع ${req.files.length} ملف بنجاح`,
          data: fileRecords
        });
      });
    } catch (error) {
      console.error('خطأ في رفع الملفات:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // حفظ سجل الملف في قاعدة البيانات
  async saveFileRecord(file, userId, metadata = {}) {
    try {
      const result = await pool.query(`
        INSERT INTO file_uploads (
          filename, original_name, file_path, file_size, mime_type,
          uploaded_by, entity_type, entity_id, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
        RETURNING *
      `, [
        file.filename,
        file.originalname,
        file.path,
        file.size,
        file.mimetype,
        userId,
        metadata.entityType || null,
        metadata.entityId || null,
        JSON.stringify(metadata)
      ]);

      return result.rows[0];
    } catch (error) {
      console.error('خطأ في حفظ سجل الملف:', error);
      throw error;
    }
  }

  // الحصول على جميع الملفات
  async getAllFiles(req, res) {
    try {
      const { page = 1, limit = 10, entityType, entityId } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT f.*, u.full_name as uploaded_by_name,
               COUNT(*) OVER() as total_count
        FROM file_uploads f
        LEFT JOIN users u ON f.uploaded_by = u.id
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;

      if (entityType) {
        paramCount++;
        query += ` AND f.entity_type = $${paramCount}`;
        queryParams.push(entityType);
      }

      if (entityId) {
        paramCount++;
        query += ` AND f.entity_id = $${paramCount}`;
        queryParams.push(entityId);
      }

      query += ` ORDER BY f.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(query, queryParams);

      const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          filename: row.filename,
          originalName: row.original_name,
          fileSize: row.file_size,
          mimeType: row.mime_type,
          entityType: row.entity_type,
          entityId: row.entity_id,
          uploadedBy: row.uploaded_by_name,
          uploadedAt: row.created_at,
          url: `/uploads/${row.file_path.split('/').slice(-2).join('/')}`
        })),
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalCount,
          hasNext: page < totalPages,
          hasPrev: page > 1
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على الملفات:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // الحصول على ملف واحد
  async getFile(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT f.*, u.full_name as uploaded_by_name
        FROM file_uploads f
        LEFT JOIN users u ON f.uploaded_by = u.id
        WHERE f.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'الملف غير موجود'
        });
      }

      const file = result.rows[0];
      res.json({
        success: true,
        data: {
          id: file.id,
          filename: file.filename,
          originalName: file.original_name,
          fileSize: file.file_size,
          mimeType: file.mime_type,
          entityType: file.entity_type,
          entityId: file.entity_id,
          uploadedBy: file.uploaded_by_name,
          uploadedAt: file.created_at,
          metadata: file.metadata,
          url: `/uploads/${file.file_path.split('/').slice(-2).join('/')}`
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على الملف:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // تحميل ملف
  async downloadFile(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT * FROM file_uploads WHERE id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'الملف غير موجود'
        });
      }

      const file = result.rows[0];
      const filePath = file.file_path;

      // التحقق من وجود الملف
      try {
        await fs.access(filePath);
      } catch (err) {
        return res.status(404).json({
          success: false,
          error: 'الملف غير موجود على الخادم'
        });
      }

      // إعداد headers للتحميل
      res.setHeader('Content-Disposition', `attachment; filename="${file.original_name}"`);
      res.setHeader('Content-Type', file.mime_type);

      // إرسال الملف
      res.sendFile(path.resolve(filePath));

    } catch (error) {
      console.error('خطأ في تحميل الملف:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // حذف ملف
  async deleteFile(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT * FROM file_uploads WHERE id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'الملف غير موجود'
        });
      }

      const file = result.rows[0];

      // التحقق من الصلاحيات (المالك أو المدير)
      if (file.uploaded_by !== req.user.id && !['Admin', 'Director'].includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          error: 'ليس لديك صلاحية لحذف هذا الملف'
        });
      }

      // حذف الملف من النظام
      try {
        await fs.unlink(file.file_path);
      } catch (err) {
        console.warn('فشل في حذف الملف من النظام:', err.message);
      }

      // حذف السجل من قاعدة البيانات
      await pool.query('DELETE FROM file_uploads WHERE id = $1', [id]);

      res.json({
        success: true,
        message: 'تم حذف الملف بنجاح'
      });

    } catch (error) {
      console.error('خطأ في حذف الملف:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }

  // الحصول على إحصائيات الملفات
  async getFileStats(req, res) {
    try {
      const stats = await pool.query(`
        SELECT 
          COUNT(*) as total_files,
          SUM(file_size) as total_size,
          COUNT(CASE WHEN mime_type LIKE 'image/%' THEN 1 END) as image_files,
          COUNT(CASE WHEN mime_type = 'application/pdf' THEN 1 END) as pdf_files,
          COUNT(CASE WHEN mime_type LIKE 'video/%' THEN 1 END) as video_files,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as recent_files
        FROM file_uploads
      `);

      const entityStats = await pool.query(`
        SELECT entity_type, COUNT(*) as count
        FROM file_uploads
        WHERE entity_type IS NOT NULL
        GROUP BY entity_type
        ORDER BY count DESC
      `);

      res.json({
        success: true,
        data: {
          overview: stats.rows[0],
          entityDistribution: entityStats.rows
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على إحصائيات الملفات:', error);
      res.status(500).json({
        success: false,
        error: 'خطأ في الخادم الداخلي'
      });
    }
  }
}

module.exports = new UploadController();

