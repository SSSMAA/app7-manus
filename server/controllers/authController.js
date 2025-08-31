const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const pool = require('../config/database');
const { generateToken, comparePassword, verifyToken } = require('../config/auth');

class AuthController {
  // تسجيل الدخول
  async login(req, res) {
    try {
      const { username, password } = req.body;

      // البحث عن المستخدم
      const userResult = await pool.query(
        'SELECT id, username, password_hash, full_name, role, status, email FROM users WHERE username = $1',
        [username]
      );

      if (userResult.rows.length === 0) {
        return res.status(401).json({ 
          success: false,
          error: 'بيانات الدخول غير صحيحة' 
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

      // التحقق من كلمة المرور
      const isValidPassword = await comparePassword(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ 
          success: false,
          error: 'بيانات الدخول غير صحيحة' 
        });
      }

      // تحديث آخر تسجيل دخول
      await pool.query(
        'UPDATE users SET last_login = NOW() WHERE id = $1',
        [user.id]
      );

      // إنشاء JWT token
      const token = generateToken(user.id, user.role);

      // إرجاع بيانات المستخدم
      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          role: user.role,
          status: user.status,
          email: user.email
        }
      });

    } catch (error) {
      console.error('خطأ في تسجيل الدخول:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // التحقق من الرمز المميز
  async verifyToken(req, res) {
    try {
      const authHeader = req.headers['authorization'];
      const token = authHeader && authHeader.split(' ')[1];

      if (!token) {
        return res.status(401).json({ 
          success: false,
          error: 'لم يتم توفير رمز المصادقة' 
        });
      }

      const decoded = verifyToken(token);

      // الحصول على بيانات المستخدم المحدثة
      const userResult = await pool.query(
        'SELECT id, username, full_name, role, status, email FROM users WHERE id = $1 AND status = $2',
        [decoded.userId, 'Active']
      );

      if (userResult.rows.length === 0) {
        return res.status(401).json({ 
          success: false,
          error: 'المستخدم غير موجود أو غير نشط' 
        });
      }

      const user = userResult.rows[0];
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          role: user.role,
          status: user.status,
          email: user.email
        }
      });

    } catch (error) {
      console.error('خطأ في التحقق من الرمز المميز:', error);
      res.status(401).json({ 
        success: false,
        error: 'رمز المصادقة غير صالح' 
      });
    }
  }

  // تسجيل الخروج
  async logout(req, res) {
    try {
      // في حالة JWT، يمكن إضافة الرمز المميز إلى قائمة سوداء
      // أو ببساطة إرجاع رسالة نجاح
      res.json({
        success: true,
        message: 'تم تسجيل الخروج بنجاح'
      });
    } catch (error) {
      console.error('خطأ في تسجيل الخروج:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تغيير كلمة المرور
  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;
      const userId = req.user.id;

      // الحصول على كلمة المرور الحالية
      const userResult = await pool.query(
        'SELECT password_hash FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المستخدم غير موجود' 
        });
      }

      const user = userResult.rows[0];

      // التحقق من كلمة المرور الحالية
      const isValidPassword = await comparePassword(currentPassword, user.password_hash);
      if (!isValidPassword) {
        return res.status(400).json({ 
          success: false,
          error: 'كلمة المرور الحالية غير صحيحة' 
        });
      }

      // تشفير كلمة المرور الجديدة
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // تحديث كلمة المرور
      await pool.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [hashedNewPassword, userId]
      );

      res.json({
        success: true,
        message: 'تم تغيير كلمة المرور بنجاح'
      });

    } catch (error) {
      console.error('خطأ في تغيير كلمة المرور:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على ملف المستخدم الشخصي
  async getProfile(req, res) {
    try {
      const userId = req.user.id;

      const userResult = await pool.query(
        `SELECT id, username, full_name, email, role, status, phone, 
         created_at, updated_at, last_login 
         FROM users WHERE id = $1`,
        [userId]
      );

      if (userResult.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المستخدم غير موجود' 
        });
      }

      const user = userResult.rows[0];
      res.json({
        success: true,
        user: {
          id: user.id,
          username: user.username,
          fullName: user.full_name,
          email: user.email,
          role: user.role,
          status: user.status,
          phone: user.phone,
          createdAt: user.created_at,
          updatedAt: user.updated_at,
          lastLogin: user.last_login
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على الملف الشخصي:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تحديث الملف الشخصي
  async updateProfile(req, res) {
    try {
      const userId = req.user.id;
      const { fullName, email, phone } = req.body;

      // التحقق من وجود البريد الإلكتروني لمستخدم آخر
      if (email) {
        const emailCheck = await pool.query(
          'SELECT id FROM users WHERE email = $1 AND id != $2',
          [email, userId]
        );

        if (emailCheck.rows.length > 0) {
          return res.status(400).json({ 
            success: false,
            error: 'البريد الإلكتروني مستخدم بالفعل' 
          });
        }
      }

      // تحديث البيانات
      const updateResult = await pool.query(
        `UPDATE users 
         SET full_name = COALESCE($1, full_name),
             email = COALESCE($2, email),
             phone = COALESCE($3, phone),
             updated_at = NOW()
         WHERE id = $4
         RETURNING id, username, full_name, email, phone, role, status`,
        [fullName, email, phone, userId]
      );

      if (updateResult.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المستخدم غير موجود' 
        });
      }

      const updatedUser = updateResult.rows[0];
      res.json({
        success: true,
        message: 'تم تحديث الملف الشخصي بنجاح',
        user: {
          id: updatedUser.id,
          username: updatedUser.username,
          fullName: updatedUser.full_name,
          email: updatedUser.email,
          phone: updatedUser.phone,
          role: updatedUser.role,
          status: updatedUser.status
        }
      });

    } catch (error) {
      console.error('خطأ في تحديث الملف الشخصي:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }
}

module.exports = new AuthController();

