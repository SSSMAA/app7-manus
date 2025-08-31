const { GoogleGenerativeAI } = require('@google/generative-ai');
const pool = require('../config/database');

// تهيئة Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || 'your_api_key_here');

class AIController {
  // الحصول على تحليل ذكي للطلاب
  async getStudentAnalytics(req, res) {
    try {
      const { studentId } = req.params;

      // الحصول على بيانات الطالب
      const studentResult = await pool.query(`
        SELECT s.*, g.name as group_name, g.subject, g.level
        FROM students s
        LEFT JOIN groups g ON s.group_id = g.id
        WHERE s.id = $1
      `, [studentId]);

      if (studentResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'الطالب غير موجود'
        });
      }

      const student = studentResult.rows[0];

      // الحصول على سجل الحضور
      const attendanceResult = await pool.query(`
        SELECT status, date, COUNT(*) as count
        FROM attendance
        WHERE student_id = $1 AND date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY status, date
        ORDER BY date DESC
      `, [studentId]);

      // الحصول على سجل المدفوعات
      const paymentsResult = await pool.query(`
        SELECT status, amount, payment_date
        FROM payments
        WHERE student_id = $1
        ORDER BY payment_date DESC
        LIMIT 10
      `, [studentId]);

      // إعداد البيانات للذكاء الاصطناعي
      const studentData = {
        name: student.full_name,
        group: student.group_name,
        subject: student.subject,
        level: student.level,
        enrollmentDate: student.enrollment_date,
        attendance: attendanceResult.rows,
        payments: paymentsResult.rows,
        status: student.status
      };

      // إنشاء prompt للذكاء الاصطناعي
      const prompt = `
        قم بتحليل بيانات الطالب التالية وقدم تقريراً شاملاً باللغة العربية:
        
        اسم الطالب: ${studentData.name}
        المجموعة: ${studentData.group || 'غير محدد'}
        المادة: ${studentData.subject || 'غير محدد'}
        المستوى: ${studentData.level || 'غير محدد'}
        تاريخ التسجيل: ${studentData.enrollmentDate}
        الحالة: ${studentData.status}
        
        سجل الحضور (آخر 30 يوم):
        ${JSON.stringify(studentData.attendance, null, 2)}
        
        سجل المدفوعات (آخر 10 دفعات):
        ${JSON.stringify(studentData.payments, null, 2)}
        
        يرجى تقديم:
        1. تحليل أداء الطالب
        2. نقاط القوة والضعف
        3. توصيات لتحسين الأداء
        4. تنبيهات مهمة (إن وجدت)
        5. خطة عمل مقترحة
        
        قدم التحليل بشكل مفصل ومفيد للمدرسين وأولياء الأمور.
      `;

      // استدعاء Gemini AI
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(prompt);
      const analysis = result.response.text();

      // حفظ التحليل في قاعدة البيانات
      await pool.query(`
        INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        req.user.id,
        'AI Analysis Generated',
        'Student',
        studentId,
        JSON.stringify({ type: 'student_analytics', prompt_length: prompt.length })
      ]);

      res.json({
        success: true,
        data: {
          studentInfo: {
            id: student.id,
            name: student.full_name,
            group: student.group_name,
            subject: student.subject,
            level: student.level
          },
          analysis: analysis,
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('خطأ في تحليل الطالب بالذكاء الاصطناعي:', error);
      res.status(500).json({
        success: false,
        error: 'فشل في إنشاء التحليل الذكي'
      });
    }
  }

  // الحصول على تحليل ذكي للمجموعة
  async getGroupAnalytics(req, res) {
    try {
      const { groupId } = req.params;

      // الحصول على بيانات المجموعة
      const groupResult = await pool.query(`
        SELECT g.*, t.full_name as teacher_name,
               COUNT(s.id) as student_count
        FROM groups g
        LEFT JOIN teachers t ON g.teacher_id = t.id
        LEFT JOIN students s ON g.id = s.group_id AND s.status = 'Active'
        WHERE g.id = $1
        GROUP BY g.id, t.full_name
      `, [groupId]);

      if (groupResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'المجموعة غير موجودة'
        });
      }

      const group = groupResult.rows[0];

      // الحصول على إحصائيات الحضور
      const attendanceStats = await pool.query(`
        SELECT 
          a.status,
          COUNT(*) as count,
          ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 2) as percentage
        FROM attendance a
        JOIN students s ON a.student_id = s.id
        WHERE s.group_id = $1 AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY a.status
      `, [groupId]);

      // الحصول على إحصائيات المدفوعات
      const paymentStats = await pool.query(`
        SELECT 
          p.status,
          COUNT(*) as count,
          SUM(p.amount) as total_amount
        FROM payments p
        JOIN students s ON p.student_id = s.id
        WHERE s.group_id = $1
        GROUP BY p.status
      `, [groupId]);

      // إعداد البيانات للذكاء الاصطناعي
      const groupData = {
        name: group.name,
        subject: group.subject,
        level: group.level,
        teacher: group.teacher_name,
        studentCount: parseInt(group.student_count),
        maxStudents: group.max_students,
        schedule: group.schedule,
        attendanceStats: attendanceStats.rows,
        paymentStats: paymentStats.rows,
        status: group.status
      };

      const prompt = `
        قم بتحليل بيانات المجموعة التعليمية التالية وقدم تقريراً شاملاً باللغة العربية:
        
        اسم المجموعة: ${groupData.name}
        المادة: ${groupData.subject}
        المستوى: ${groupData.level}
        المدرس: ${groupData.teacher || 'غير محدد'}
        عدد الطلاب: ${groupData.studentCount}/${groupData.maxStudents}
        الجدول الزمني: ${JSON.stringify(groupData.schedule)}
        الحالة: ${groupData.status}
        
        إحصائيات الحضور (آخر 30 يوم):
        ${JSON.stringify(groupData.attendanceStats, null, 2)}
        
        إحصائيات المدفوعات:
        ${JSON.stringify(groupData.paymentStats, null, 2)}
        
        يرجى تقديم:
        1. تقييم أداء المجموعة العام
        2. تحليل معدلات الحضور والغياب
        3. تقييم الوضع المالي للمجموعة
        4. نقاط القوة والتحديات
        5. توصيات لتحسين الأداء
        6. اقتراحات للمدرس
        
        قدم التحليل بشكل مفيد لإدارة المؤسسة التعليمية.
      `;

      // استدعاء Gemini AI
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(prompt);
      const analysis = result.response.text();

      // حفظ التحليل في قاعدة البيانات
      await pool.query(`
        INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        req.user.id,
        'AI Analysis Generated',
        'Group',
        groupId,
        JSON.stringify({ type: 'group_analytics', prompt_length: prompt.length })
      ]);

      res.json({
        success: true,
        data: {
          groupInfo: {
            id: group.id,
            name: group.name,
            subject: group.subject,
            level: group.level,
            teacher: group.teacher_name,
            studentCount: groupData.studentCount
          },
          analysis: analysis,
          generatedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      console.error('خطأ في تحليل المجموعة بالذكاء الاصطناعي:', error);
      res.status(500).json({
        success: false,
        error: 'فشل في إنشاء التحليل الذكي'
      });
    }
  }

  // مساعد ذكي للدردشة
  async chatAssistant(req, res) {
    try {
      const { message, context } = req.body;

      if (!message) {
        return res.status(400).json({
          success: false,
          error: 'الرسالة مطلوبة'
        });
      }

      // إعداد السياق حسب دور المستخدم
      let systemContext = '';
      switch (req.user.role) {
        case 'Admin':
        case 'Director':
          systemContext = 'أنت مساعد ذكي لإدارة المؤسسة التعليمية. يمكنك مساعدة في جميع جوانب الإدارة.';
          break;
        case 'Teacher':
          systemContext = 'أنت مساعد ذكي للمدرسين. ساعد في أمور التدريس وإدارة الطلاب.';
          break;
        case 'Agent':
          systemContext = 'أنت مساعد ذكي لوكلاء التسجيل. ساعد في أمور الطلاب والمدفوعات.';
          break;
        case 'Marketer':
          systemContext = 'أنت مساعد ذكي للتسويق. ساعد في الحملات التسويقية وجذب الطلاب.';
          break;
        default:
          systemContext = 'أنت مساعد ذكي لنظام إدارة المؤسسة التعليمية.';
      }

      const prompt = `
        ${systemContext}
        
        السياق الإضافي: ${context || 'لا يوجد'}
        
        سؤال المستخدم: ${message}
        
        يرجى الإجابة باللغة العربية بشكل مفيد ومفصل. إذا كان السؤال يتعلق بوظائف النظام، قدم إرشادات واضحة.
      `;

      // استدعاء Gemini AI
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(prompt);
      const response = result.response.text();

      // حفظ المحادثة في قاعدة البيانات
      await pool.query(`
        INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        req.user.id,
        'AI Chat',
        'Assistant',
        null,
        JSON.stringify({ 
          message: message.substring(0, 100), 
          response_length: response.length,
          context: context 
        })
      ]);

      res.json({
        success: true,
        data: {
          message: message,
          response: response,
          timestamp: new Date().toISOString(),
          userRole: req.user.role
        }
      });

    } catch (error) {
      console.error('خطأ في المساعد الذكي:', error);
      res.status(500).json({
        success: false,
        error: 'فشل في الحصول على رد من المساعد الذكي'
      });
    }
  }

  // توليد تقرير ذكي
  async generateReport(req, res) {
    try {
      const { reportType, dateFrom, dateTo, filters } = req.body;

      let data = {};
      let prompt = '';

      switch (reportType) {
        case 'students':
          // تقرير الطلاب
          const studentsData = await pool.query(`
            SELECT s.*, g.name as group_name, g.subject, g.level
            FROM students s
            LEFT JOIN groups g ON s.group_id = g.id
            WHERE s.created_at BETWEEN $1 AND $2
          `, [dateFrom, dateTo]);

          data = studentsData.rows;
          prompt = `
            قم بإنشاء تقرير شامل عن الطلاب للفترة من ${dateFrom} إلى ${dateTo}:
            
            بيانات الطلاب:
            ${JSON.stringify(data, null, 2)}
            
            يرجى تقديم:
            1. إحصائيات عامة
            2. توزيع الطلاب حسب المجموعات
            3. تحليل معدلات التسجيل
            4. توصيات لتحسين الخدمات
          `;
          break;

        case 'financial':
          // تقرير مالي
          const financialData = await pool.query(`
            SELECT 
              (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE payment_date BETWEEN $1 AND $2 AND status = 'Paid') as total_income,
              (SELECT COALESCE(SUM(amount), 0) FROM expenses WHERE expense_date BETWEEN $1 AND $2 AND status = 'Approved') as total_expenses
          `, [dateFrom, dateTo]);

          data = financialData.rows[0];
          prompt = `
            قم بإنشاء تقرير مالي للفترة من ${dateFrom} إلى ${dateTo}:
            
            إجمالي الإيرادات: ${data.total_income}
            إجمالي المصروفات: ${data.total_expenses}
            صافي الربح: ${data.total_income - data.total_expenses}
            
            يرجى تقديم تحليل مالي شامل مع توصيات لتحسين الوضع المالي.
          `;
          break;

        default:
          return res.status(400).json({
            success: false,
            error: 'نوع التقرير غير مدعوم'
          });
      }

      // استدعاء Gemini AI
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(prompt);
      const report = result.response.text();

      // حفظ التقرير في قاعدة البيانات
      await pool.query(`
        INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        req.user.id,
        'AI Report Generated',
        'Report',
        null,
        JSON.stringify({ 
          reportType, 
          dateFrom, 
          dateTo, 
          dataCount: Array.isArray(data) ? data.length : 1 
        })
      ]);

      res.json({
        success: true,
        data: {
          reportType,
          period: { from: dateFrom, to: dateTo },
          report: report,
          generatedAt: new Date().toISOString(),
          generatedBy: req.user.fullName
        }
      });

    } catch (error) {
      console.error('خطأ في توليد التقرير الذكي:', error);
      res.status(500).json({
        success: false,
        error: 'فشل في إنشاء التقرير الذكي'
      });
    }
  }

  // التنبؤ بالطلاب المعرضين للانسحاب
  async predictAtRiskStudents(req, res) {
    try {
      // الحصول على بيانات الطلاب مع سجل الحضور والمدفوعات
      const studentsData = await pool.query(`
        SELECT 
          s.id, s.full_name, s.enrollment_date, s.status,
          g.name as group_name, g.subject, g.level,
          COUNT(CASE WHEN a.status = 'Absent' THEN 1 END) as absent_count,
          COUNT(CASE WHEN a.status = 'Present' THEN 1 END) as present_count,
          COUNT(CASE WHEN p.status = 'Overdue' THEN 1 END) as overdue_payments,
          COUNT(CASE WHEN p.status = 'Paid' THEN 1 END) as paid_payments
        FROM students s
        LEFT JOIN groups g ON s.group_id = g.id
        LEFT JOIN attendance a ON s.id = a.student_id AND a.date >= CURRENT_DATE - INTERVAL '30 days'
        LEFT JOIN payments p ON s.id = p.student_id
        WHERE s.status = 'Active'
        GROUP BY s.id, s.full_name, s.enrollment_date, s.status, g.name, g.subject, g.level
        HAVING COUNT(a.id) > 0 OR COUNT(p.id) > 0
      `);

      const prompt = `
        قم بتحليل بيانات الطلاب التالية للتنبؤ بالطلاب المعرضين لخطر الانسحاب:
        
        ${JSON.stringify(studentsData.rows, null, 2)}
        
        يرجى تحليل كل طالب بناءً على:
        1. معدل الغياب (absent_count vs present_count)
        2. المدفوعات المتأخرة (overdue_payments)
        3. مدة التسجيل
        4. نمط الحضور
        
        قدم:
        1. قائمة بالطلاب المعرضين للخطر مرتبة حسب مستوى الخطر
        2. أسباب تصنيف كل طالب
        3. توصيات للتدخل المبكر
        4. خطة عمل لكل حالة
        
        اجعل التحليل عملياً ومفيداً لاتخاذ إجراءات فورية.
      `;

      // استدعاء Gemini AI
      const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
      const result = await model.generateContent(prompt);
      const prediction = result.response.text();

      // حفظ التنبؤ في قاعدة البيانات
      await pool.query(`
        INSERT INTO activity_log (user_id, action, entity_type, entity_id, details, created_at)
        VALUES ($1, $2, $3, $4, $5, NOW())
      `, [
        req.user.id,
        'AI Prediction Generated',
        'Students',
        null,
        JSON.stringify({ 
          type: 'at_risk_prediction', 
          students_analyzed: studentsData.rows.length 
        })
      ]);

      res.json({
        success: true,
        data: {
          studentsAnalyzed: studentsData.rows.length,
          prediction: prediction,
          generatedAt: new Date().toISOString(),
          generatedBy: req.user.fullName
        }
      });

    } catch (error) {
      console.error('خطأ في التنبؤ بالطلاب المعرضين للخطر:', error);
      res.status(500).json({
        success: false,
        error: 'فشل في إنشاء التنبؤ الذكي'
      });
    }
  }
}

module.exports = new AIController();

