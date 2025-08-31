const pool = require('../config/database');

class GroupController {
  // الحصول على جميع المجموعات
  async getAllGroups(req, res) {
    try {
      const { page = 1, limit = 10, search = '', status = '', teacher_id = '', level = '' } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT g.*, t.full_name as teacher_name, t.phone as teacher_phone,
               COUNT(s.id) as student_count,
               COUNT(*) OVER() as total_count
        FROM groups g
        LEFT JOIN teachers t ON g.teacher_id = t.id
        LEFT JOIN students s ON g.id = s.group_id AND s.status = 'Active'
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;

      // إضافة فلاتر البحث
      if (search) {
        paramCount++;
        query += ` AND (g.name ILIKE $${paramCount} OR g.subject ILIKE $${paramCount} OR t.full_name ILIKE $${paramCount})`;
        queryParams.push(`%${search}%`);
      }

      if (status) {
        paramCount++;
        query += ` AND g.status = $${paramCount}`;
        queryParams.push(status);
      }

      if (teacher_id) {
        paramCount++;
        query += ` AND g.teacher_id = $${paramCount}`;
        queryParams.push(teacher_id);
      }

      if (level) {
        paramCount++;
        query += ` AND g.level = $${paramCount}`;
        queryParams.push(level);
      }

      query += ` GROUP BY g.id, t.full_name, t.phone ORDER BY g.created_at DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(query, queryParams);

      const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          name: row.name,
          subject: row.subject,
          level: row.level,
          teacherId: row.teacher_id,
          teacherName: row.teacher_name,
          teacherPhone: row.teacher_phone,
          maxStudents: row.max_students,
          studentCount: parseInt(row.student_count),
          schedule: row.schedule,
          status: row.status,
          startDate: row.start_date,
          endDate: row.end_date,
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
      console.error('خطأ في الحصول على المجموعات:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على مجموعة واحدة
  async getGroup(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT g.*, t.full_name as teacher_name, t.phone as teacher_phone, t.email as teacher_email
        FROM groups g
        LEFT JOIN teachers t ON g.teacher_id = t.id
        LEFT JOIN users u ON t.user_id = u.id
        WHERE g.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المجموعة غير موجودة' 
        });
      }

      const group = result.rows[0];

      // الحصول على الطلاب في المجموعة
      const studentsResult = await pool.query(`
        SELECT id, full_name, phone, email, status, enrollment_date
        FROM students
        WHERE group_id = $1 AND status = 'Active'
        ORDER BY full_name
      `, [id]);

      res.json({
        success: true,
        data: {
          id: group.id,
          name: group.name,
          subject: group.subject,
          level: group.level,
          teacherId: group.teacher_id,
          teacherName: group.teacher_name,
          teacherPhone: group.teacher_phone,
          teacherEmail: group.teacher_email,
          maxStudents: group.max_students,
          schedule: group.schedule,
          status: group.status,
          startDate: group.start_date,
          endDate: group.end_date,
          description: group.description,
          notes: group.notes,
          students: studentsResult.rows,
          createdAt: group.created_at,
          updatedAt: group.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إضافة مجموعة جديدة
  async createGroup(req, res) {
    try {
      const {
        name,
        subject,
        level,
        teacherId,
        maxStudents,
        schedule,
        startDate,
        endDate,
        description,
        notes
      } = req.body;

      // التحقق من عدم وجود مجموعة بنفس الاسم
      const existingGroup = await pool.query(
        'SELECT id FROM groups WHERE name = $1',
        [name]
      );

      if (existingGroup.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'يوجد مجموعة بنفس الاسم' 
        });
      }

      // التحقق من وجود المدرس
      if (teacherId) {
        const teacherExists = await pool.query('SELECT id FROM teachers WHERE id = $1 AND status = $2', [teacherId, 'Active']);
        if (teacherExists.rows.length === 0) {
          return res.status(400).json({ 
            success: false,
            error: 'المدرس المحدد غير موجود أو غير نشط' 
          });
        }
      }

      const result = await pool.query(`
        INSERT INTO groups (
          name, subject, level, teacher_id, max_students,
          schedule, status, start_date, end_date,
          description, notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, NOW(), NOW())
        RETURNING *
      `, [
        name, subject, level, teacherId, maxStudents,
        schedule, 'Active', startDate, endDate,
        description, notes
      ]);

      const newGroup = result.rows[0];
      res.status(201).json({
        success: true,
        message: 'تم إضافة المجموعة بنجاح',
        data: {
          id: newGroup.id,
          name: newGroup.name,
          subject: newGroup.subject,
          level: newGroup.level,
          teacherId: newGroup.teacher_id,
          maxStudents: newGroup.max_students,
          schedule: newGroup.schedule,
          status: newGroup.status,
          startDate: newGroup.start_date,
          endDate: newGroup.end_date,
          description: newGroup.description,
          notes: newGroup.notes,
          createdAt: newGroup.created_at
        }
      });

    } catch (error) {
      console.error('خطأ في إضافة المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تحديث مجموعة
  async updateGroup(req, res) {
    try {
      const { id } = req.params;
      const {
        name,
        subject,
        level,
        teacherId,
        maxStudents,
        schedule,
        status,
        startDate,
        endDate,
        description,
        notes
      } = req.body;

      // التحقق من وجود المجموعة
      const groupExists = await pool.query('SELECT id FROM groups WHERE id = $1', [id]);
      if (groupExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المجموعة غير موجودة' 
        });
      }

      // التحقق من عدم تكرار الاسم
      if (name) {
        const duplicateCheck = await pool.query(
          'SELECT id FROM groups WHERE name = $1 AND id != $2',
          [name, id]
        );

        if (duplicateCheck.rows.length > 0) {
          return res.status(400).json({ 
            success: false,
            error: 'يوجد مجموعة أخرى بنفس الاسم' 
          });
        }
      }

      // التحقق من وجود المدرس
      if (teacherId) {
        const teacherExists = await pool.query('SELECT id FROM teachers WHERE id = $1 AND status = $2', [teacherId, 'Active']);
        if (teacherExists.rows.length === 0) {
          return res.status(400).json({ 
            success: false,
            error: 'المدرس المحدد غير موجود أو غير نشط' 
          });
        }
      }

      const result = await pool.query(`
        UPDATE groups SET
          name = COALESCE($1, name),
          subject = COALESCE($2, subject),
          level = COALESCE($3, level),
          teacher_id = COALESCE($4, teacher_id),
          max_students = COALESCE($5, max_students),
          schedule = COALESCE($6, schedule),
          status = COALESCE($7, status),
          start_date = COALESCE($8, start_date),
          end_date = COALESCE($9, end_date),
          description = COALESCE($10, description),
          notes = COALESCE($11, notes),
          updated_at = NOW()
        WHERE id = $12
        RETURNING *
      `, [
        name, subject, level, teacherId, maxStudents,
        schedule, status, startDate, endDate,
        description, notes, id
      ]);

      const updatedGroup = result.rows[0];
      res.json({
        success: true,
        message: 'تم تحديث المجموعة بنجاح',
        data: {
          id: updatedGroup.id,
          name: updatedGroup.name,
          subject: updatedGroup.subject,
          level: updatedGroup.level,
          teacherId: updatedGroup.teacher_id,
          maxStudents: updatedGroup.max_students,
          schedule: updatedGroup.schedule,
          status: updatedGroup.status,
          startDate: updatedGroup.start_date,
          endDate: updatedGroup.end_date,
          description: updatedGroup.description,
          notes: updatedGroup.notes,
          updatedAt: updatedGroup.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في تحديث المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // حذف مجموعة
  async deleteGroup(req, res) {
    try {
      const { id } = req.params;

      // التحقق من وجود المجموعة
      const groupExists = await pool.query('SELECT id FROM groups WHERE id = $1', [id]);
      if (groupExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المجموعة غير موجودة' 
        });
      }

      // التحقق من وجود طلاب في المجموعة
      const studentsCheck = await pool.query('SELECT id FROM students WHERE group_id = $1 AND status = $2', [id, 'Active']);
      if (studentsCheck.rows.length > 0) {
        return res.status(400).json({ 
          success: false,
          error: 'لا يمكن حذف المجموعة لوجود طلاب مسجلين بها' 
        });
      }

      // تعطيل المجموعة بدلاً من حذفها
      await pool.query('UPDATE groups SET status = $1, updated_at = NOW() WHERE id = $2', ['Inactive', id]);

      res.json({
        success: true,
        message: 'تم حذف المجموعة بنجاح'
      });

    } catch (error) {
      console.error('خطأ في حذف المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إضافة طالب إلى مجموعة
  async addStudentToGroup(req, res) {
    try {
      const { id } = req.params;
      const { studentId } = req.body;

      // التحقق من وجود المجموعة
      const groupResult = await pool.query('SELECT max_students FROM groups WHERE id = $1 AND status = $2', [id, 'Active']);
      if (groupResult.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'المجموعة غير موجودة أو غير نشطة' 
        });
      }

      const maxStudents = groupResult.rows[0].max_students;

      // التحقق من وجود الطالب
      const studentExists = await pool.query('SELECT id, group_id FROM students WHERE id = $1 AND status = $2', [studentId, 'Active']);
      if (studentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الطالب غير موجود أو غير نشط' 
        });
      }

      // التحقق من أن الطالب ليس في مجموعة أخرى
      if (studentExists.rows[0].group_id && studentExists.rows[0].group_id !== parseInt(id)) {
        return res.status(400).json({ 
          success: false,
          error: 'الطالب مسجل في مجموعة أخرى' 
        });
      }

      // التحقق من عدد الطلاب الحالي
      const currentStudentsResult = await pool.query('SELECT COUNT(*) as count FROM students WHERE group_id = $1 AND status = $2', [id, 'Active']);
      const currentStudents = parseInt(currentStudentsResult.rows[0].count);

      if (currentStudents >= maxStudents) {
        return res.status(400).json({ 
          success: false,
          error: 'المجموعة ممتلئة' 
        });
      }

      // إضافة الطالب إلى المجموعة
      await pool.query('UPDATE students SET group_id = $1, updated_at = NOW() WHERE id = $2', [id, studentId]);

      res.json({
        success: true,
        message: 'تم إضافة الطالب إلى المجموعة بنجاح'
      });

    } catch (error) {
      console.error('خطأ في إضافة الطالب إلى المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إزالة طالب من مجموعة
  async removeStudentFromGroup(req, res) {
    try {
      const { id, studentId } = req.params;

      // التحقق من وجود الطالب في المجموعة
      const studentExists = await pool.query('SELECT id FROM students WHERE id = $1 AND group_id = $2', [studentId, id]);
      if (studentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الطالب غير موجود في هذه المجموعة' 
        });
      }

      // إزالة الطالب من المجموعة
      await pool.query('UPDATE students SET group_id = NULL, updated_at = NOW() WHERE id = $1', [studentId]);

      res.json({
        success: true,
        message: 'تم إزالة الطالب من المجموعة بنجاح'
      });

    } catch (error) {
      console.error('خطأ في إزالة الطالب من المجموعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على إحصائيات المجموعات
  async getGroupStats(req, res) {
    try {
      const stats = await pool.query(`
        SELECT 
          COUNT(*) as total_groups,
          COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_groups,
          COUNT(CASE WHEN status = 'Inactive' THEN 1 END) as inactive_groups,
          AVG(max_students) as average_capacity
        FROM groups
      `);

      const subjectStats = await pool.query(`
        SELECT subject, COUNT(*) as group_count, SUM(max_students) as total_capacity
        FROM groups
        WHERE status = 'Active'
        GROUP BY subject
        ORDER BY group_count DESC
      `);

      const levelStats = await pool.query(`
        SELECT level, COUNT(*) as group_count, SUM(max_students) as total_capacity
        FROM groups
        WHERE status = 'Active'
        GROUP BY level
        ORDER BY group_count DESC
      `);

      res.json({
        success: true,
        data: {
          overview: stats.rows[0],
          subjectDistribution: subjectStats.rows,
          levelDistribution: levelStats.rows
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على إحصائيات المجموعات:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }
}

module.exports = new GroupController();

