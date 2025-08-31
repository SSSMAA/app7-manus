const pool = require('../config/database');
const bcrypt = require('bcryptjs');

class TeacherController {
  // الحصول على جميع المدرسين
  async getAllTeachers(req, res) {
    try {
      const { page = 1, limit = 10, search = '', status = '', subject = '' } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT t.*, u.username, u.email as user_email, u.status as user_status,
               COUNT(*) OVER() as total_count
        FROM teachers t
        LEFT JOIN users u ON t.user_id = u.id
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;

      // إضافة فلاتر البحث
      if (search) {
        paramCount++;
        query += ` AND (t.full_name ILIKE $${paramCount} OR t.phone ILIKE $${paramCount} OR u.email ILIKE $${paramCount})`;
        queryParams.push(`%${search}%`);
      }

      if (status) {
        paramCount++;
        query += ` AND t.status = $${paramCount}`;
        queryParams.push(status);
      }

      if (subject) {
        paramCount++;
        query += ` AND $${paramCount} = ANY(t.subjects)`;
        queryParams.push(subject);
      }

      query += ` ORDER BY t.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(query, queryParams);

      const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          userId: row.user_id,
          username: row.username,
          fullName: row.full_name,
          email: row.user_email,
          phone: row.phone,
          subjects: row.subjects,
          qualifications: row.qualifications,
          experience: row.experience,
          salary: row.salary,
          status: row.status,
          hireDate: row.hire_date,
          createdAt: row.created_at,
          updatedAt: row.updated_at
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
      console.error('خطأ في الحصول على المدرسين:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على مدرس واحد
  async getTeacher(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT t.*, u.username, u.email as user_email, u.status as user_status
        FROM teachers t
        LEFT JOIN users u ON t.user_id = u.id
        WHERE t.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المدرس غير موجود' 
        });
      }

      const teacher = result.rows[0];

      // الحصول على المجموعات التي يدرسها
      const groupsResult = await pool.query(`
        SELECT g.id, g.name, g.level, g.subject
        FROM groups g
        WHERE g.teacher_id = $1 AND g.status = 'Active'
      `, [id]);

      res.json({
        success: true,
        data: {
          id: teacher.id,
          userId: teacher.user_id,
          username: teacher.username,
          fullName: teacher.full_name,
          email: teacher.user_email,
          phone: teacher.phone,
          subjects: teacher.subjects,
          qualifications: teacher.qualifications,
          experience: teacher.experience,
          salary: teacher.salary,
          status: teacher.status,
          hireDate: teacher.hire_date,
          address: teacher.address,
          notes: teacher.notes,
          groups: groupsResult.rows,
          createdAt: teacher.created_at,
          updatedAt: teacher.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على المدرس:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إضافة مدرس جديد
  async createTeacher(req, res) {
    try {
      const {
        username,
        email,
        password,
        fullName,
        phone,
        subjects,
        qualifications,
        experience,
        salary,
        address,
        notes
      } = req.body;

      // التحقق من عدم وجود مستخدم بنفس اسم المستخدم أو البريد الإلكتروني
      const existingUser = await pool.query(
        'SELECT id FROM users WHERE username = $1 OR email = $2',
        [username, email]
      );

      if (existingUser.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'يوجد مستخدم مسجل بنفس اسم المستخدم أو البريد الإلكتروني' 
        });
      }

      // التحقق من عدم وجود مدرس بنفس رقم الهاتف
      const existingTeacher = await pool.query(
        'SELECT id FROM teachers WHERE phone = $1',
        [phone]
      );

      if (existingTeacher.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'يوجد مدرس مسجل بنفس رقم الهاتف' 
        });
      }

      // بدء المعاملة
      await pool.query('BEGIN');

      try {
        // تشفير كلمة المرور
        const saltRounds = 12;
        const hashedPassword = await bcrypt.hash(password, saltRounds);

        // إنشاء حساب المستخدم
        const userResult = await pool.query(`
          INSERT INTO users (username, email, password_hash, full_name, role, status, created_at, updated_at)
          VALUES ($1, $2, $3, $4, $5, $6, NOW(), NOW())
          RETURNING id
        `, [username, email, hashedPassword, fullName, 'Teacher', 'Active']);

        const userId = userResult.rows[0].id;

        // إنشاء ملف المدرس
        const teacherResult = await pool.query(`
          INSERT INTO teachers (
            user_id, full_name, phone, subjects, qualifications,
            experience, salary, address, notes, status,
            hire_date, created_at, updated_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), NOW())
          RETURNING *
        `, [
          userId, fullName, phone, subjects, qualifications,
          experience, salary, address, notes, 'Active'
        ]);

        await pool.query('COMMIT');

        const newTeacher = teacherResult.rows[0];
        res.status(201).json({
          success: true,
          message: 'تم إضافة المدرس بنجاح',
          data: {
            id: newTeacher.id,
            userId: newTeacher.user_id,
            username: username,
            fullName: newTeacher.full_name,
            email: email,
            phone: newTeacher.phone,
            subjects: newTeacher.subjects,
            qualifications: newTeacher.qualifications,
            experience: newTeacher.experience,
            salary: newTeacher.salary,
            status: newTeacher.status,
            hireDate: newTeacher.hire_date,
            createdAt: newTeacher.created_at
          }
        });

      } catch (error) {
        await pool.query('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('خطأ في إضافة المدرس:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تحديث بيانات مدرس
  async updateTeacher(req, res) {
    try {
      const { id } = req.params;
      const {
        fullName,
        phone,
        subjects,
        qualifications,
        experience,
        salary,
        status,
        address,
        notes
      } = req.body;

      // التحقق من وجود المدرس
      const teacherExists = await pool.query('SELECT user_id FROM teachers WHERE id = $1', [id]);
      if (teacherExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المدرس غير موجود' 
        });
      }

      const userId = teacherExists.rows[0].user_id;

      // التحقق من عدم تكرار رقم الهاتف
      if (phone) {
        const duplicateCheck = await pool.query(
          'SELECT id FROM teachers WHERE phone = $1 AND id != $2',
          [phone, id]
        );

        if (duplicateCheck.rows.length > 0) {
          return res.status(400).json({ 
            success: false,
            error: 'يوجد مدرس آخر مسجل بنفس رقم الهاتف' 
          });
        }
      }

      // بدء المعاملة
      await pool.query('BEGIN');

      try {
        // تحديث بيانات المدرس
        const teacherResult = await pool.query(`
          UPDATE teachers SET
            full_name = COALESCE($1, full_name),
            phone = COALESCE($2, phone),
            subjects = COALESCE($3, subjects),
            qualifications = COALESCE($4, qualifications),
            experience = COALESCE($5, experience),
            salary = COALESCE($6, salary),
            status = COALESCE($7, status),
            address = COALESCE($8, address),
            notes = COALESCE($9, notes),
            updated_at = NOW()
          WHERE id = $10
          RETURNING *
        `, [
          fullName, phone, subjects, qualifications,
          experience, salary, status, address, notes, id
        ]);

        // تحديث بيانات المستخدم
        if (fullName || status) {
          await pool.query(`
            UPDATE users SET
              full_name = COALESCE($1, full_name),
              status = COALESCE($2, status),
              updated_at = NOW()
            WHERE id = $3
          `, [fullName, status, userId]);
        }

        await pool.query('COMMIT');

        const updatedTeacher = teacherResult.rows[0];
        res.json({
          success: true,
          message: 'تم تحديث بيانات المدرس بنجاح',
          data: {
            id: updatedTeacher.id,
            fullName: updatedTeacher.full_name,
            phone: updatedTeacher.phone,
            subjects: updatedTeacher.subjects,
            qualifications: updatedTeacher.qualifications,
            experience: updatedTeacher.experience,
            salary: updatedTeacher.salary,
            status: updatedTeacher.status,
            address: updatedTeacher.address,
            notes: updatedTeacher.notes,
            updatedAt: updatedTeacher.updated_at
          }
        });

      } catch (error) {
        await pool.query('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('خطأ في تحديث المدرس:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // حذف مدرس
  async deleteTeacher(req, res) {
    try {
      const { id } = req.params;

      // التحقق من وجود المدرس
      const teacherExists = await pool.query('SELECT user_id FROM teachers WHERE id = $1', [id]);
      if (teacherExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المدرس غير موجود' 
        });
      }

      const userId = teacherExists.rows[0].user_id;

      // التحقق من وجود مجموعات مرتبطة بالمدرس
      const groupsCheck = await pool.query('SELECT id FROM groups WHERE teacher_id = $1 AND status = $2', [id, 'Active']);
      if (groupsCheck.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'لا يمكن حذف المدرس لوجود مجموعات مرتبطة به' 
        });
      }

      // بدء المعاملة
      await pool.query('BEGIN');

      try {
        // تعطيل حساب المدرس
        await pool.query('UPDATE teachers SET status = $1, updated_at = NOW() WHERE id = $2', ['Inactive', id]);
        
        // تعطيل حساب المستخدم
        await pool.query('UPDATE users SET status = $1, updated_at = NOW() WHERE id = $2', ['Inactive', userId]);

        await pool.query('COMMIT');

        res.json({
          success: true,
          message: 'تم حذف المدرس بنجاح'
        });

      } catch (error) {
        await pool.query('ROLLBACK');
        throw error;
      }

    } catch (error) {
      console.error('خطأ في حذف المدرس:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على إحصائيات المدرسين
  async getTeacherStats(req, res) {
    try {
      const stats = await pool.query(`
        SELECT 
          COUNT(*) as total_teachers,
          COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_teachers,
          COUNT(CASE WHEN status = 'Inactive' THEN 1 END) as inactive_teachers,
          AVG(salary) as average_salary,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as new_teachers_this_month
        FROM teachers
      `);

      const subjectStats = await pool.query(`
        SELECT subject, COUNT(*) as teacher_count
        FROM (
          SELECT unnest(subjects) as subject
          FROM teachers
          WHERE status = 'Active'
        ) as subject_list
        GROUP BY subject
        ORDER BY teacher_count DESC
      `);

      res.json({
        success: true,
        data: {
          overview: stats.rows[0],
          subjectDistribution: subjectStats.rows
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على إحصائيات المدرسين:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }
}

module.exports = new TeacherController();

