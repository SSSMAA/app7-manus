const { body, param, query, validationResult } = require('express-validator');

/**
 * Middleware للتحقق من نتائج التحقق من صحة البيانات
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: 'بيانات غير صالحة',
      details: errors.array().map(error => ({
        field: error.path,
        message: error.msg,
        value: error.value
      }))
    });
  }
  next();
};

/**
 * قواعد التحقق من صحة بيانات المصادقة
 */
const authValidation = {
  login: [
    body('username')
      .notEmpty()
      .withMessage('اسم المستخدم مطلوب')
      .isLength({ min: 3, max: 50 })
      .withMessage('اسم المستخدم يجب أن يكون بين 3 و 50 حرف'),
    
    body('password')
      .notEmpty()
      .withMessage('كلمة المرور مطلوبة')
      .isLength({ min: 6 })
      .withMessage('كلمة المرور يجب أن تكون على الأقل 6 أحرف'),
    
    handleValidationErrors
  ],

  register: [
    body('username')
      .notEmpty()
      .withMessage('اسم المستخدم مطلوب')
      .isLength({ min: 3, max: 50 })
      .withMessage('اسم المستخدم يجب أن يكون بين 3 و 50 حرف')
      .matches(/^[a-zA-Z0-9_]+$/)
      .withMessage('اسم المستخدم يجب أن يحتوي على أحرف وأرقام و _ فقط'),
    
    body('password')
      .isLength({ min: 8 })
      .withMessage('كلمة المرور يجب أن تكون على الأقل 8 أحرف')
      .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
      .withMessage('كلمة المرور يجب أن تحتوي على حرف كبير وصغير ورقم'),
    
    body('fullName')
      .notEmpty()
      .withMessage('الاسم الكامل مطلوب')
      .isLength({ min: 2, max: 100 })
      .withMessage('الاسم الكامل يجب أن يكون بين 2 و 100 حرف'),
    
    body('role')
      .isIn(['Admin', 'Director', 'HeadTrainer', 'Teacher', 'Agent', 'Marketer'])
      .withMessage('الدور غير صالح'),
    
    handleValidationErrors
  ]
};

// User validation rules (للتوافق مع الكود الموجود)
const validateUser = [
  body('username').trim().isLength({ min: 3, max: 50 }).withMessage('اسم المستخدم يجب أن يكون بين 3-50 حرف'),
  body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('الاسم الكامل يجب أن يكون بين 2-100 حرف'),
  body('role').isIn(['Admin', 'Director', 'Marketer', 'HeadTrainer', 'Agent', 'Teacher']).withMessage('الدور غير صالح'),
  body('status').isIn(['Active', 'Inactive']).withMessage('الحالة غير صالحة'),
];

// Student validation rules (للتوافق مع الكود الموجود)
const validateStudent = [
  body('studentName').trim().isLength({ min: 2, max: 100 }).withMessage('اسم الطالب يجب أن يكون بين 2-100 حرف'),
  body('parentName').trim().isLength({ min: 2, max: 100 }).withMessage('اسم ولي الأمر يجب أن يكون بين 2-100 حرف'),
  body('phoneNumber').matches(/^(\+966|0)?[5-9][0-9]{8}$/).withMessage('رقم الهاتف غير صالح'),
  body('age').isInt({ min: 5, max: 25 }).withMessage('العمر يجب أن يكون بين 5 و 25'),
  body('level').isIn(['مبتدئ', 'متوسط', 'متقدم']).withMessage('المستوى غير صالح'),
];

// Payment validation rules (للتوافق مع الكود الموجود)
const validatePayment = [
  body('studentId').isUUID().withMessage('معرف الطالب غير صالح'),
  body('amount').isFloat({ min: 0 }).withMessage('المبلغ يجب أن يكون موجب'),
  body('method').isIn(['Credit Card', 'Bank Transfer', 'Cash']).withMessage('طريقة الدفع غير صالحة'),
];

// Teacher validation rules (للتوافق مع الكود الموجود)
const validateTeacher = [
  body('fullName').trim().isLength({ min: 2, max: 100 }).withMessage('الاسم الكامل يجب أن يكون بين 2-100 حرف'),
  body('phoneNumber').matches(/^(\+966|0)?[5-9][0-9]{8}$/).withMessage('رقم الهاتف غير صالح'),
  body('email').isEmail().withMessage('البريد الإلكتروني غير صالح'),
  body('specialization').isIn(['لغة عربية', 'رياضيات', 'فيزياء', 'كيمياء', 'أخرى']).withMessage('التخصص غير صالح'),
  body('experienceYears').isInt({ min: 0, max: 50 }).withMessage('سنوات الخبرة يجب أن تكون بين 0-50'),
  body('salary').isFloat({ min: 0 }).withMessage('الراتب يجب أن يكون موجب'),
];

/**
 * قواعد التحقق من صحة بيانات الحضور
 */
const attendanceValidation = {
  bulkSave: [
    body('records')
      .isArray({ min: 1 })
      .withMessage('يجب أن تحتوي على سجل واحد على الأقل'),
    
    body('records.*.studentId')
      .isUUID()
      .withMessage('معرف الطالب غير صالح'),
    
    body('records.*.date')
      .isISO8601()
      .withMessage('التاريخ غير صالح'),
    
    body('records.*.status')
      .isIn(['Present', 'Absent', 'Late', 'Excused'])
      .withMessage('حالة الحضور غير صالحة'),
    
    handleValidationErrors
  ]
};

/**
 * قواعد التحقق من صحة بيانات الذكاء الاصطناعي
 */
const aiValidation = {
  chat: [
    body('message')
      .notEmpty()
      .withMessage('الرسالة مطلوبة')
      .isLength({ min: 1, max: 1000 })
      .withMessage('الرسالة يجب أن تكون بين 1 و 1000 حرف'),
    
    body('context')
      .optional()
      .isLength({ max: 500 })
      .withMessage('السياق يجب أن يكون أقل من 500 حرف'),
    
    handleValidationErrors
  ]
};

/**
 * قواعد التحقق من صحة معاملات عامة
 */
const commonValidation = {
  id: [
    param('id')
      .isUUID()
      .withMessage('المعرف غير صالح'),
    
    handleValidationErrors
  ],

  pagination: [
    query('page')
      .optional()
      .isInt({ min: 1 })
      .withMessage('رقم الصفحة يجب أن يكون رقم موجب'),
    
    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 })
      .withMessage('حد النتائج يجب أن يكون بين 1 و 100'),
    
    handleValidationErrors
  ]
};

/**
 * تنظيف البيانات المدخلة
 */
const sanitizeInput = (req, res, next) => {
  // تنظيف النصوص من HTML tags
  const sanitizeString = (str) => {
    if (typeof str !== 'string') return str;
    return str.replace(/<[^>]*>/g, '').trim();
  };

  // تطبيق التنظيف على body
  if (req.body && typeof req.body === 'object') {
    Object.keys(req.body).forEach(key => {
      if (typeof req.body[key] === 'string') {
        req.body[key] = sanitizeString(req.body[key]);
      }
    });
  }

  // تطبيق التنظيف على query parameters
  if (req.query && typeof req.query === 'object') {
    Object.keys(req.query).forEach(key => {
      if (typeof req.query[key] === 'string') {
        req.query[key] = sanitizeString(req.query[key]);
      }
    });
  }

  next();
};

module.exports = {
  handleValidationErrors,
  authValidation,
  validateUser,
  validateStudent,
  validatePayment,
  validateTeacher,
  attendanceValidation,
  aiValidation,
  commonValidation,
  sanitizeInput
};