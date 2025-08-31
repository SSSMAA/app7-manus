const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// إعدادات JWT
const JWT_SECRET = process.env.JWT_SECRET || 'ischoolgo_jwt_secret_key_2025_very_secure';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '24h';
const JWT_REFRESH_EXPIRES_IN = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

/**
 * إنشاء JWT token
 * @param {number} userId - معرف المستخدم
 * @param {string} role - دور المستخدم
 * @param {string} expiresIn - مدة انتهاء الصلاحية
 * @returns {string} JWT token
 */
const generateToken = (userId, role, expiresIn = JWT_EXPIRES_IN) => {
  try {
    const payload = {
      userId: userId,
      role: role,
      iat: Math.floor(Date.now() / 1000),
      type: 'access'
    };

    return jwt.sign(payload, JWT_SECRET, { 
      expiresIn: expiresIn,
      issuer: 'ischoolgo-system',
      audience: 'ischoolgo-users'
    });
  } catch (error) {
    console.error('خطأ في إنشاء JWT token:', error);
    throw new Error('فشل في إنشاء رمز المصادقة');
  }
};

/**
 * التحقق من صحة JWT token
 * @param {string} token - JWT token
 * @returns {object} البيانات المفكوكة من الرمز المميز
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET, {
      issuer: 'ischoolgo-system',
      audience: 'ischoolgo-users'
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new Error('انتهت صلاحية رمز المصادقة');
    } else if (error.name === 'JsonWebTokenError') {
      throw new Error('رمز المصادقة غير صالح');
    } else {
      console.error('خطأ في التحقق من JWT token:', error);
      throw new Error('فشل في التحقق من رمز المصادقة');
    }
  }
};

/**
 * تشفير كلمة المرور
 * @param {string} password - كلمة المرور الخام
 * @returns {Promise<string>} كلمة المرور المشفرة
 */
const hashPassword = async (password) => {
  try {
    const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
    return await bcrypt.hash(password, saltRounds);
  } catch (error) {
    console.error('خطأ في تشفير كلمة المرور:', error);
    throw new Error('فشل في تشفير كلمة المرور');
  }
};

/**
 * مقارنة كلمة المرور
 * @param {string} password - كلمة المرور الخام
 * @param {string} hashedPassword - كلمة المرور المشفرة
 * @returns {Promise<boolean>} نتيجة المقارنة
 */
const comparePassword = async (password, hashedPassword) => {
  try {
    return await bcrypt.compare(password, hashedPassword);
  } catch (error) {
    console.error('خطأ في مقارنة كلمة المرور:', error);
    throw new Error('فشل في التحقق من كلمة المرور');
  }
};

/**
 * التحقق من صلاحيات المستخدم
 * @param {string} userRole - دور المستخدم
 * @param {string|string[]} requiredRoles - الأدوار المطلوبة
 * @returns {boolean} نتيجة التحقق
 */
const hasPermission = (userRole, requiredRoles) => {
  if (!requiredRoles) {
    return true;
  }

  if (typeof requiredRoles === 'string') {
    requiredRoles = [requiredRoles];
  }

  // Admin له صلاحية الوصول لكل شيء
  if (userRole === 'Admin') {
    return true;
  }

  return requiredRoles.includes(userRole);
};

module.exports = {
  generateToken,
  verifyToken,
  hashPassword,
  comparePassword,
  hasPermission,
  JWT_SECRET,
  JWT_EXPIRES_IN
};