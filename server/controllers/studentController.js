const pool = require('../config/database');

class StudentController {
  // الحصول على جميع الطلاب
  async getAllStudents(req, res) {
    try {
      const { page = 1, limit = 10, search = '', status = '', group_id = '' } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT s.*, g.name as group_name, g.level as group_level,
               COUNT(*) OVER() as total_count
        FROM students s
        LEFT JOIN groups g ON s.group_id = g.id
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;

      // إضافة فلاتر البحث
      if (search) {
        paramCount++;
        query += ` AND (s.full_name ILIKE $${paramCount} OR s.phone ILIKE $${paramCount} OR s.email ILIKE $${paramCount})`;
        queryParams.push(`%${search}%`);
      }

      if (status) {
        paramCount++;
        query += ` AND s.status = $${paramCount}`;
        queryParams.push(status);
      }

      if (group_id) {
        paramCount++;
        query += ` AND s.group_id = $${paramCount}`;
        queryParams.push(group_id);
      }

      query += ` ORDER BY s.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(query, queryParams);

      const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          fullName: row.full_name,
          email: row.email,
          phone: row.phone,
          dateOfBirth: row.date_of_birth,
          address: row.address,
          parentName: row.parent_name,
          parentPhone: row.parent_phone,
          status: row.status,
          groupId: row.group_id,
          groupName: row.group_name,
          groupLevel: row.group_level,
          enrollmentDate: row.enrollment_date,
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
      console.error('خطأ في الحصول على الطلاب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على طالب واحد
  async getStudent(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT s.*, g.name as group_name, g.level as group_level
        FROM students s
        LEFT JOIN groups g ON s.group_id = g.id
        WHERE s.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الطالب غير موجود' 
        });
      }

      const student = result.rows[0];
      res.json({
        success: true,
        data: {
          id: student.id,
          fullName: student.full_name,
          email: student.email,
          phone: student.phone,
          dateOfBirth: student.date_of_birth,
          address: student.address,
          parentName: student.parent_name,
          parentPhone: student.parent_phone,
          status: student.status,
          groupId: student.group_id,
          groupName: student.group_name,
          groupLevel: student.group_level,
          enrollmentDate: student.enrollment_date,
          notes: student.notes,
          createdAt: student.created_at,
          updatedAt: student.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على الطالب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إضافة طالب جديد
  async createStudent(req, res) {
    try {
      const {
        fullName,
        email,
        phone,
        dateOfBirth,
        address,
        parentName,
        parentPhone,
        groupId,
        notes
      } = req.body;

      // التحقق من عدم وجود طالب بنفس البريد الإلكتروني أو الهاتف
      const existingStudent = await pool.query(
        'SELECT id FROM students WHERE email = $1 OR phone = $2',
        [email, phone]
      );

      if (existingStudent.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'يوجد طالب مسجل بنفس البريد الإلكتروني أو رقم الهاتف' 
        });
      }

      // التحقق من وجود المجموعة
      if (groupId) {
        const groupExists = await pool.query('SELECT id FROM groups WHERE id = $1', [groupId]);
        if (groupExists.rows.length === 0) {
          return res.status(400).json({ 
            success: false,
            error: 'المجموعة المحددة غير موجودة' 
          });
        }
      }

      const result = await pool.query(`
        INSERT INTO students (
          full_name, email, phone, date_of_birth, address,
          parent_name, parent_phone, group_id, notes, status,
          enrollment_date, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW(), NOW(), NOW())
        RETURNING *
      `, [
        fullName, email, phone, dateOfBirth, address,
        parentName, parentPhone, groupId, notes, 'Active'
      ]);

      const newStudent = result.rows[0];
      res.status(201).json({
        success: true,
        message: 'تم إضافة الطالب بنجاح',
        data: {
          id: newStudent.id,
          fullName: newStudent.full_name,
          email: newStudent.email,
          phone: newStudent.phone,
          dateOfBirth: newStudent.date_of_birth,
          address: newStudent.address,
          parentName: newStudent.parent_name,
          parentPhone: newStudent.parent_phone,
          groupId: newStudent.group_id,
          status: newStudent.status,
          enrollmentDate: newStudent.enrollment_date,
          notes: newStudent.notes,
          createdAt: newStudent.created_at
        }
      });

    } catch (error) {
      console.error('خطأ في إضافة الطالب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تحديث بيانات طالب
  async updateStudent(req, res) {
    try {
      const { id } = req.params;
      const {
        fullName,
        email,
        phone,
        dateOfBirth,
        address,
        parentName,
        parentPhone,
        groupId,
        status,
        notes
      } = req.body;

      // التحقق من وجود الطالب
      const studentExists = await pool.query('SELECT id FROM students WHERE id = $1', [id]);
      if (studentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الطالب غير موجود' 
        });
      }

      // التحقق من عدم تكرار البريد الإلكتروني أو الهاتف
      if (email || phone) {
        const duplicateCheck = await pool.query(
          'SELECT id FROM students WHERE (email = $1 OR phone = $2) AND id != $3',
          [email, phone, id]
        );

        if (duplicateCheck.rows.length > 0) {
          return res.status(400).json({ 
            success: false,
            error: 'يوجد طالب آخر مسجل بنفس البريد الإلكتروني أو رقم الهاتف' 
          });
        }
      }

      // التحقق من وجود المجموعة
      if (groupId) {
        const groupExists = await pool.query('SELECT id FROM groups WHERE id = $1', [groupId]);
        if (groupExists.rows.length === 0) {
          return res.status(400).json({ 
            success: false,
            error: 'المجموعة المحددة غير موجودة' 
          });
        }
      }

      const result = await pool.query(`
        UPDATE students SET
          full_name = COALESCE($1, full_name),
          email = COALESCE($2, email),
          phone = COALESCE($3, phone),
          date_of_birth = COALESCE($4, date_of_birth),
          address = COALESCE($5, address),
          parent_name = COALESCE($6, parent_name),
          parent_phone = COALESCE($7, parent_phone),
          group_id = COALESCE($8, group_id),
          status = COALESCE($9, status),
          notes = COALESCE($10, notes),
          updated_at = NOW()
        WHERE id = $11
        RETURNING *
      `, [
        fullName, email, phone, dateOfBirth, address,
        parentName, parentPhone, groupId, status, notes, id
      ]);

      const updatedStudent = result.rows[0];
      res.json({
        success: true,
        message: 'تم تحديث بيانات الطالب بنجاح',
        data: {
          id: updatedStudent.id,
          fullName: updatedStudent.full_name,
          email: updatedStudent.email,
          phone: updatedStudent.phone,
          dateOfBirth: updatedStudent.date_of_birth,
          address: updatedStudent.address,
          parentName: updatedStudent.parent_name,
          parentPhone: updatedStudent.parent_phone,
          groupId: updatedStudent.group_id,
          status: updatedStudent.status,
          notes: updatedStudent.notes,
          updatedAt: updatedStudent.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في تحديث الطالب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // حذف طالب
  async deleteStudent(req, res) {
    try {
      const { id } = req.params;

      // التحقق من وجود الطالب
      const studentExists = await pool.query('SELECT id FROM students WHERE id = $1', [id]);
      if (studentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الطالب غير موجود' 
        });
      }

      // حذف الطالب (أو تعطيل الحساب)
      await pool.query('UPDATE students SET status = $1, updated_at = NOW() WHERE id = $2', ['Inactive', id]);

      res.json({
        success: true,
        message: 'تم حذف الطالب بنجاح'
      });

    } catch (error) {
      console.error('خطأ في حذف الطالب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على إحصائيات الطلاب
  async getStudentStats(req, res) {
    try {
      const stats = await pool.query(`
        SELECT 
          COUNT(*) as total_students,
          COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_students,
          COUNT(CASE WHEN status = 'Inactive' THEN 1 END) as inactive_students,
          COUNT(CASE WHEN status = 'Graduated' THEN 1 END) as graduated_students,
          COUNT(CASE WHEN created_at >= CURRENT_DATE - INTERVAL '30 days' THEN 1 END) as new_students_this_month
        FROM students
      `);

      const groupStats = await pool.query(`
        SELECT g.name, g.level, COUNT(s.id) as student_count
        FROM groups g
        LEFT JOIN students s ON g.id = s.group_id AND s.status = 'Active'
        GROUP BY g.id, g.name, g.level
        ORDER BY student_count DESC
      `);

      res.json({
        success: true,
        data: {
          overview: stats.rows[0],
          groupDistribution: groupStats.rows
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على إحصائيات الطلاب:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }
}

module.exports = new StudentController();

