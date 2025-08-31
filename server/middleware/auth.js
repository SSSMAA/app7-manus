const { verifyToken, hasPermission } = require('../config/auth');
const pool = require('../config/database');

/**
 * Middleware للتحقق من المصادقة
 * يتحقق من وجود وصحة JWT token
 */
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({ 
        success: false,
        error: 'رمز المصادقة مطلوب' 
      });
    }

    // التحقق من صحة الرمز المميز
    const decoded = verifyToken(token);

    // التحقق من وجود المستخدم في قاعدة البيانات
    const userResult = await pool.query(
      'SELECT id, username, full_name, role, status FROM users WHERE id = $1',
      [decoded.userId]
    );

    if (userResult.rows.length === 0) {
      return res.status(401).json({ 
        success: false,
        error: 'المستخدم غير موجود' 
      });
    }

    const user = userResult.rows[0];

    // التحقق من حالة المستخدم
    if (user.status !== 'Active') {
      return res.status(401).json({ 
        success: false,
        error: 'الحساب غير نشط' 
      });
    }

    // إضافة بيانات المستخدم إلى الطلب
    req.user = {
      id: user.id,
      username: user.username,
      fullName: user.full_name,
      role: user.role,
      status: user.status
    };

    next();
  } catch (error) {
    console.error('خطأ في middleware المصادقة:', error);
    
    if (error.message.includes('انتهت صلاحية') || error.message.includes('غير صالح')) {
      return res.status(401).json({ 
        success: false,
        error: error.message 
      });
    }

    return res.status(500).json({ 
      success: false,
      error: 'خطأ في الخادم الداخلي' 
    });
  }
};

/**
 * Middleware للتحقق من الأذونات
 * يتحقق من أن المستخدم له الدور المطلوب
 * @param {string|string[]} requiredRoles - الأدوار المطلوبة
 */
const requireRole = (requiredRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ 
          success: false,
          error: 'يجب تسجيل الدخول أولاً' 
        });
      }

      const userRole = req.user.role;
      
      if (!hasPermission(userRole, requiredRoles)) {
        return res.status(403).json({ 
          success: false,
          error: 'ليس لديك صلاحية للوصول إلى هذا المورد' 
        });
      }

      next();
    } catch (error) {
      console.error('خطأ في middleware الأذونات:', error);
      return res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  };
};

// للتوافق مع الكود الموجود
const authorizeRoles = (...roles) => {
  return requireRole(roles);
};

/**
 * Middleware للتحقق من أن المستخدم مدير
 */
const requireAdmin = requireRole('Admin');

/**
 * Middleware للتحقق من أن المستخدم مدير أو مدير المؤسسة
 */
const requireAdminOrDirector = requireRole(['Admin', 'Director']);

/**
 * Middleware للتحقق من أن المستخدم له صلاحيات إدارية
 */
const requireManagement = requireRole(['Admin', 'Director', 'HeadTrainer']);

module.exports = {
  authenticateToken,
  requireRole,
  authorizeRoles,
  requireAdmin,
  requireAdminOrDirector,
  requireManagement
};