const express = require('express');
const uploadController = require('../controllers/uploadController');
const { authenticateToken, requireRole, requireAdmin } = require('../middleware/auth');
const { single, multiple, fields, checkStorageSpace } = require('../middleware/upload');

const router = express.Router();

// رفع ملف واحد
router.post('/single',
  authenticateToken,
  checkStorageSpace(),
  single('file'),
  uploadController.uploadSingle
);

// رفع ملفات متعددة
router.post('/multiple',
  authenticateToken,
  checkStorageSpace(),
  multiple('files', 5),
  uploadController.uploadMultiple
);

// رفع صورة الطالب
router.post('/student-photo',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
  single('student_photo'),
  uploadController.uploadSingle
);

// رفع وثيقة الطالب
router.post('/student-document',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
  single('student_document'),
  uploadController.uploadSingle
);

// رفع صورة المدرس
router.post('/teacher-photo',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  single('teacher_photo'),
  uploadController.uploadSingle
);

// رفع وثيقة المدرس
router.post('/teacher-document',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  single('teacher_document'),
  uploadController.uploadSingle
);

// رفع إيصال دفع
router.post('/receipt',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer', 'Agent']),
  single('receipt_file'),
  uploadController.uploadSingle
);

// رفع إيصال مصروف
router.post('/expense-receipt',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  single('expense_receipt'),
  uploadController.uploadSingle
);

// رفع صورة الملف الشخصي
router.post('/profile-photo',
  authenticateToken,
  single('profile_photo'),
  uploadController.uploadSingle
);

// رفع مواد تسويقية
router.post('/marketing-material',
  authenticateToken,
  requireRole(['Admin', 'Director', 'Marketer']),
  single('marketing_material'),
  uploadController.uploadSingle
);

// رفع تقرير
router.post('/report',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  single('report_file'),
  uploadController.uploadSingle
);

// رفع ملف استيراد
router.post('/import',
  authenticateToken,
  requireRole(['Admin', 'Director']),
  single('import_file'),
  uploadController.uploadSingle
);

// رفع ملفات متعددة بحقول مختلفة
router.post('/mixed',
  authenticateToken,
  fields([
    { name: 'documents', maxCount: 3 },
    { name: 'images', maxCount: 5 },
    { name: 'receipts', maxCount: 2 }
  ]),
  uploadController.uploadMultiple
);

// الحصول على جميع الملفات
router.get('/',
  authenticateToken,
  uploadController.getAllFiles
);

// الحصول على ملف واحد
router.get('/:id',
  authenticateToken,
  uploadController.getFile
);

// تحميل ملف
router.get('/:id/download',
  authenticateToken,
  uploadController.downloadFile
);

// حذف ملف
router.delete('/:id',
  authenticateToken,
  uploadController.deleteFile
);

// الحصول على إحصائيات الملفات
router.get('/stats/overview',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  uploadController.getFileStats
);

// خدمة الملفات الثابتة (للعرض المباشر)
router.use('/files', express.static('uploads', {
  // إعدادات الأمان
  dotfiles: 'deny',
  index: false,
  redirect: false,
  setHeaders: (res, path, stat) => {
    // إعداد headers الأمان
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('X-Frame-Options', 'DENY');
    res.set('X-XSS-Protection', '1; mode=block');
    
    // تحديد نوع المحتوى بناءً على الامتداد
    const ext = path.split('.').pop().toLowerCase();
    const contentTypes = {
      'jpg': 'image/jpeg',
      'jpeg': 'image/jpeg',
      'png': 'image/png',
      'gif': 'image/gif',
      'webp': 'image/webp',
      'pdf': 'application/pdf',
      'doc': 'application/msword',
      'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'xls': 'application/vnd.ms-excel',
      'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'txt': 'text/plain',
      'csv': 'text/csv'
    };
    
    if (contentTypes[ext]) {
      res.set('Content-Type', contentTypes[ext]);
    }
  }
}));

// معالجة الأخطاء للملفات
router.use((error, req, res, next) => {
  console.error('خطأ في routes الملفات:', error);
  
  if (error.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({
      success: false,
      error: 'حجم الملف كبير جداً'
    });
  }
  
  if (error.code === 'LIMIT_FILE_COUNT') {
    return res.status(400).json({
      success: false,
      error: 'عدد الملفات كبير جداً'
    });
  }
  
  if (error.code === 'INVALID_FILE_TYPE') {
    return res.status(400).json({
      success: false,
      error: error.message
    });
  }
  
  res.status(500).json({
    success: false,
    error: 'خطأ في الخادم الداخلي'
  });
});

module.exports = router;

