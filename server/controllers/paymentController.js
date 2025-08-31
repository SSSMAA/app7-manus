const pool = require('../config/database');

class PaymentController {
  // الحصول على جميع المدفوعات
  async getAllPayments(req, res) {
    try {
      const { page = 1, limit = 10, search = '', status = '', student_id = '', date_from = '', date_to = '' } = req.query;
      const offset = (page - 1) * limit;

      let query = `
        SELECT p.*, s.full_name as student_name, s.phone as student_phone,
               COUNT(*) OVER() as total_count
        FROM payments p
        LEFT JOIN students s ON p.student_id = s.id
        WHERE 1=1
      `;
      
      const queryParams = [];
      let paramCount = 0;

      // إضافة فلاتر البحث
      if (search) {
        paramCount++;
        query += ` AND (s.full_name ILIKE $${paramCount} OR s.phone ILIKE $${paramCount} OR p.receipt_number ILIKE $${paramCount})`;
        queryParams.push(`%${search}%`);
      }

      if (status) {
        paramCount++;
        query += ` AND p.status = $${paramCount}`;
        queryParams.push(status);
      }

      if (student_id) {
        paramCount++;
        query += ` AND p.student_id = $${paramCount}`;
        queryParams.push(student_id);
      }

      if (date_from) {
        paramCount++;
        query += ` AND p.payment_date >= $${paramCount}`;
        queryParams.push(date_from);
      }

      if (date_to) {
        paramCount++;
        query += ` AND p.payment_date <= $${paramCount}`;
        queryParams.push(date_to);
      }

      query += ` ORDER BY p.payment_date DESC LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`;
      queryParams.push(limit, offset);

      const result = await pool.query(query, queryParams);

      const totalCount = result.rows.length > 0 ? parseInt(result.rows[0].total_count) : 0;
      const totalPages = Math.ceil(totalCount / limit);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          studentId: row.student_id,
          studentName: row.student_name,
          studentPhone: row.student_phone,
          amount: parseFloat(row.amount),
          paymentDate: row.payment_date,
          paymentMethod: row.payment_method,
          receiptNumber: row.receipt_number,
          description: row.description,
          status: row.status,
          dueDate: row.due_date,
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
      console.error('خطأ في الحصول على المدفوعات:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على دفعة واحدة
  async getPayment(req, res) {
    try {
      const { id } = req.params;

      const result = await pool.query(`
        SELECT p.*, s.full_name as student_name, s.phone as student_phone, s.email as student_email
        FROM payments p
        LEFT JOIN students s ON p.student_id = s.id
        WHERE p.id = $1
      `, [id]);

      if (result.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الدفعة غير موجودة' 
        });
      }

      const payment = result.rows[0];
      res.json({
        success: true,
        data: {
          id: payment.id,
          studentId: payment.student_id,
          studentName: payment.student_name,
          studentPhone: payment.student_phone,
          studentEmail: payment.student_email,
          amount: parseFloat(payment.amount),
          paymentDate: payment.payment_date,
          paymentMethod: payment.payment_method,
          receiptNumber: payment.receipt_number,
          description: payment.description,
          status: payment.status,
          dueDate: payment.due_date,
          notes: payment.notes,
          receiptFile: payment.receipt_file,
          createdAt: payment.created_at,
          updatedAt: payment.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على الدفعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // إضافة دفعة جديدة
  async createPayment(req, res) {
    try {
      const {
        studentId,
        amount,
        paymentDate,
        paymentMethod,
        description,
        dueDate,
        notes
      } = req.body;

      // التحقق من وجود الطالب
      const studentExists = await pool.query('SELECT id, full_name FROM students WHERE id = $1', [studentId]);
      if (studentExists.rows.length === 0) {
        return res.status(400).json({ 
          success: false,
          error: 'الطالب غير موجود' 
        });
      }

      // إنشاء رقم إيصال فريد
      const receiptNumber = `REC-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;

      const result = await pool.query(`
        INSERT INTO payments (
          student_id, amount, payment_date, payment_method,
          receipt_number, description, status, due_date,
          notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW(), NOW())
        RETURNING *
      `, [
        studentId, amount, paymentDate, paymentMethod,
        receiptNumber, description, 'Paid', dueDate, notes
      ]);

      const newPayment = result.rows[0];
      res.status(201).json({
        success: true,
        message: 'تم إضافة الدفعة بنجاح',
        data: {
          id: newPayment.id,
          studentId: newPayment.student_id,
          amount: parseFloat(newPayment.amount),
          paymentDate: newPayment.payment_date,
          paymentMethod: newPayment.payment_method,
          receiptNumber: newPayment.receipt_number,
          description: newPayment.description,
          status: newPayment.status,
          dueDate: newPayment.due_date,
          notes: newPayment.notes,
          createdAt: newPayment.created_at
        }
      });

    } catch (error) {
      console.error('خطأ في إضافة الدفعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // تحديث دفعة
  async updatePayment(req, res) {
    try {
      const { id } = req.params;
      const {
        amount,
        paymentDate,
        paymentMethod,
        description,
        status,
        dueDate,
        notes
      } = req.body;

      // التحقق من وجود الدفعة
      const paymentExists = await pool.query('SELECT id FROM payments WHERE id = $1', [id]);
      if (paymentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الدفعة غير موجودة' 
        });
      }

      const result = await pool.query(`
        UPDATE payments SET
          amount = COALESCE($1, amount),
          payment_date = COALESCE($2, payment_date),
          payment_method = COALESCE($3, payment_method),
          description = COALESCE($4, description),
          status = COALESCE($5, status),
          due_date = COALESCE($6, due_date),
          notes = COALESCE($7, notes),
          updated_at = NOW()
        WHERE id = $8
        RETURNING *
      `, [
        amount, paymentDate, paymentMethod, description,
        status, dueDate, notes, id
      ]);

      const updatedPayment = result.rows[0];
      res.json({
        success: true,
        message: 'تم تحديث الدفعة بنجاح',
        data: {
          id: updatedPayment.id,
          amount: parseFloat(updatedPayment.amount),
          paymentDate: updatedPayment.payment_date,
          paymentMethod: updatedPayment.payment_method,
          description: updatedPayment.description,
          status: updatedPayment.status,
          dueDate: updatedPayment.due_date,
          notes: updatedPayment.notes,
          updatedAt: updatedPayment.updated_at
        }
      });

    } catch (error) {
      console.error('خطأ في تحديث الدفعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // حذف دفعة
  async deletePayment(req, res) {
    try {
      const { id } = req.params;

      // التحقق من وجود الدفعة
      const paymentExists = await pool.query('SELECT id FROM payments WHERE id = $1', [id]);
      if (paymentExists.rows.length === 0) {
        return res.status(404).json({ 
          success: false,
          error: 'الدفعة غير موجودة' 
        });
      }

      // حذف الدفعة
      await pool.query('DELETE FROM payments WHERE id = $1', [id]);

      res.json({
        success: true,
        message: 'تم حذف الدفعة بنجاح'
      });

    } catch (error) {
      console.error('خطأ في حذف الدفعة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على إحصائيات المدفوعات
  async getPaymentStats(req, res) {
    try {
      const { month, year } = req.query;
      
      let dateFilter = '';
      const queryParams = [];
      
      if (month && year) {
        dateFilter = 'WHERE EXTRACT(MONTH FROM payment_date) = $1 AND EXTRACT(YEAR FROM payment_date) = $2';
        queryParams.push(month, year);
      } else if (year) {
        dateFilter = 'WHERE EXTRACT(YEAR FROM payment_date) = $1';
        queryParams.push(year);
      }

      const stats = await pool.query(`
        SELECT 
          COUNT(*) as total_payments,
          SUM(amount) as total_amount,
          COUNT(CASE WHEN status = 'Paid' THEN 1 END) as paid_payments,
          COUNT(CASE WHEN status = 'Pending' THEN 1 END) as pending_payments,
          COUNT(CASE WHEN status = 'Overdue' THEN 1 END) as overdue_payments,
          AVG(amount) as average_payment
        FROM payments
        ${dateFilter}
      `, queryParams);

      const methodStats = await pool.query(`
        SELECT payment_method, COUNT(*) as count, SUM(amount) as total
        FROM payments
        ${dateFilter}
        GROUP BY payment_method
        ORDER BY total DESC
      `, queryParams);

      const monthlyStats = await pool.query(`
        SELECT 
          EXTRACT(MONTH FROM payment_date) as month,
          EXTRACT(YEAR FROM payment_date) as year,
          COUNT(*) as payment_count,
          SUM(amount) as total_amount
        FROM payments
        WHERE payment_date >= CURRENT_DATE - INTERVAL '12 months'
        GROUP BY EXTRACT(YEAR FROM payment_date), EXTRACT(MONTH FROM payment_date)
        ORDER BY year DESC, month DESC
      `);

      res.json({
        success: true,
        data: {
          overview: stats.rows[0],
          paymentMethods: methodStats.rows,
          monthlyTrends: monthlyStats.rows
        }
      });

    } catch (error) {
      console.error('خطأ في الحصول على إحصائيات المدفوعات:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }

  // الحصول على المدفوعات المتأخرة
  async getOverduePayments(req, res) {
    try {
      const result = await pool.query(`
        SELECT p.*, s.full_name as student_name, s.phone as student_phone
        FROM payments p
        LEFT JOIN students s ON p.student_id = s.id
        WHERE p.status = 'Pending' AND p.due_date < CURRENT_DATE
        ORDER BY p.due_date ASC
      `);

      res.json({
        success: true,
        data: result.rows.map(row => ({
          id: row.id,
          studentId: row.student_id,
          studentName: row.student_name,
          studentPhone: row.student_phone,
          amount: parseFloat(row.amount),
          dueDate: row.due_date,
          daysPastDue: Math.floor((new Date() - new Date(row.due_date)) / (1000 * 60 * 60 * 24)),
          description: row.description
        }))
      });

    } catch (error) {
      console.error('خطأ في الحصول على المدفوعات المتأخرة:', error);
      res.status(500).json({ 
        success: false,
        error: 'خطأ في الخادم الداخلي' 
      });
    }
  }
}

module.exports = new PaymentController();

