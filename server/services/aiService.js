const { GoogleGenerativeAI } = require('@google/generative-ai');
const pool = require('../config/database');

// تهيئة Google Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || 'your_api_key_here');

class AIService {
  constructor() {
    this.model = genAI.getGenerativeModel({ model: 'gemini-pro' });
  }

  /**
   * إنشاء محتوى تعليمي ذكي
   * @param {string} subject - المادة
   * @param {string} level - المستوى
   * @param {string} topic - الموضوع
   * @returns {Promise<string>} المحتوى المولد
   */
  async generateEducationalContent(subject, level, topic) {
    try {
      const prompt = `
        أنت مدرس خبير في ${subject}. قم بإنشاء محتوى تعليمي شامل للموضوع التالي:
        
        المادة: ${subject}
        المستوى: ${level}
        الموضوع: ${topic}
        
        يرجى تقديم:
        1. مقدمة واضحة للموضوع
        2. الأهداف التعليمية
        3. المحتوى الأساسي مقسم إلى أقسام
        4. أمثلة عملية
        5. تمارين وأنشطة
        6. ملخص للنقاط الرئيسية
        7. أسئلة للمراجعة
        
        اجعل المحتوى مناسباً للمستوى المحدد ومفيداً للطلاب.
      `;

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error('خطأ في إنشاء المحتوى التعليمي:', error);
      throw new Error('فشل في إنشاء المحتوى التعليمي');
    }
  }

  /**
   * تحليل أداء الطالب الذكي
   * @param {number} studentId - معرف الطالب
   * @returns {Promise<Object>} التحليل والتوصيات
   */
  async analyzeStudentPerformance(studentId) {
    try {
      // جمع البيانات من قاعدة البيانات
      const studentData = await this._getStudentData(studentId);
      const attendanceData = await this._getAttendanceData(studentId);
      const paymentData = await this._getPaymentData(studentId);

      const prompt = `
        قم بتحليل أداء الطالب التالي بناءً على البيانات المتوفرة:
        
        معلومات الطالب:
        ${JSON.stringify(studentData, null, 2)}
        
        سجل الحضور:
        ${JSON.stringify(attendanceData, null, 2)}
        
        سجل المدفوعات:
        ${JSON.stringify(paymentData, null, 2)}
        
        قدم تحليلاً شاملاً يتضمن:
        1. تقييم الأداء العام
        2. نقاط القوة والضعف
        3. مؤشرات الخطر (إن وجدت)
        4. توصيات محددة للتحسين
        5. خطة عمل للمتابعة
        
        اجعل التحليل عملياً ومفيداً للمدرسين وأولياء الأمور.
      `;

      const result = await this.model.generateContent(prompt);
      return {
        studentId,
        analysis: result.response.text(),
        generatedAt: new Date().toISOString()
      };
    } catch (error) {
      console.error('خطأ في تحليل أداء الطالب:', error);
      throw new Error('فشل في تحليل أداء الطالب');
    }
  }

  /**
   * توليد خطة دراسية مخصصة
   * @param {number} groupId - معرف المجموعة
   * @param {number} duration - مدة الخطة بالأسابيع
   * @returns {Promise<string>} الخطة الدراسية
   */
  async generateStudyPlan(groupId, duration = 12) {
    try {
      const groupData = await this._getGroupData(groupId);
      const studentsData = await this._getGroupStudents(groupId);

      const prompt = `
        قم بإنشاء خطة دراسية مخصصة للمجموعة التالية:
        
        معلومات المجموعة:
        ${JSON.stringify(groupData, null, 2)}
        
        عدد الطلاب: ${studentsData.length}
        مدة الخطة: ${duration} أسبوع
        
        يرجى تقديم:
        1. الأهداف العامة للخطة
        2. توزيع المنهج على الأسابيع
        3. الأنشطة والتمارين المقترحة
        4. طرق التقييم
        5. الموارد المطلوبة
        6. جدول زمني مفصل
        7. معايير النجاح
        
        اجعل الخطة عملية وقابلة للتطبيق.
      `;

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error('خطأ في توليد الخطة الدراسية:', error);
      throw new Error('فشل في توليد الخطة الدراسية');
    }
  }

  /**
   * تحليل الاتجاهات والأنماط
   * @param {string} analysisType - نوع التحليل
   * @param {Object} filters - المرشحات
   * @returns {Promise<string>} التحليل
   */
  async analyzeTrends(analysisType, filters = {}) {
    try {
      let data = {};
      let prompt = '';

      switch (analysisType) {
        case 'enrollment':
          data = await this._getEnrollmentTrends(filters);
          prompt = `
            قم بتحليل اتجاهات التسجيل التالية:
            ${JSON.stringify(data, null, 2)}
            
            قدم:
            1. تحليل الاتجاهات العامة
            2. الأنماط الموسمية
            3. العوامل المؤثرة
            4. التوقعات المستقبلية
            5. توصيات لزيادة التسجيل
          `;
          break;

        case 'attendance':
          data = await this._getAttendanceTrends(filters);
          prompt = `
            قم بتحليل اتجاهات الحضور التالية:
            ${JSON.stringify(data, null, 2)}
            
            قدم:
            1. معدلات الحضور العامة
            2. الأنماط والاتجاهات
            3. العوامل المؤثرة على الحضور
            4. توصيات لتحسين الحضور
          `;
          break;

        case 'financial':
          data = await this._getFinancialTrends(filters);
          prompt = `
            قم بتحليل الاتجاهات المالية التالية:
            ${JSON.stringify(data, null, 2)}
            
            قدم:
            1. تحليل الإيرادات والمصروفات
            2. الاتجاهات المالية
            3. نقاط القوة والضعف
            4. توصيات لتحسين الوضع المالي
          `;
          break;

        default:
          throw new Error('نوع التحليل غير مدعوم');
      }

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error('خطأ في تحليل الاتجاهات:', error);
      throw new Error('فشل في تحليل الاتجاهات');
    }
  }

  /**
   * توليد تقارير ذكية
   * @param {string} reportType - نوع التقرير
   * @param {Object} parameters - معاملات التقرير
   * @returns {Promise<string>} التقرير
   */
  async generateIntelligentReport(reportType, parameters) {
    try {
      let data = {};
      let prompt = '';

      switch (reportType) {
        case 'monthly_summary':
          data = await this._getMonthlySummaryData(parameters);
          prompt = `
            قم بإنشاء تقرير شهري شامل بناءً على البيانات التالية:
            ${JSON.stringify(data, null, 2)}
            
            يرجى تقديم:
            1. ملخص تنفيذي
            2. الإنجازات الرئيسية
            3. التحديات والمشاكل
            4. الإحصائيات المهمة
            5. التوصيات للشهر القادم
          `;
          break;

        case 'performance_review':
          data = await this._getPerformanceData(parameters);
          prompt = `
            قم بإنشاء تقرير مراجعة الأداء بناءً على البيانات التالية:
            ${JSON.stringify(data, null, 2)}
            
            يرجى تقديم:
            1. تقييم الأداء العام
            2. مقارنة مع الأهداف المحددة
            3. نقاط القوة والضعف
            4. خطة التحسين
          `;
          break;

        default:
          throw new Error('نوع التقرير غير مدعوم');
      }

      const result = await this.model.generateContent(prompt);
      return result.response.text();
    } catch (error) {
      console.error('خطأ في توليد التقرير الذكي:', error);
      throw new Error('فشل في توليد التقرير الذكي');
    }
  }

  // دوال مساعدة لجمع البيانات
  async _getStudentData(studentId) {
    const result = await pool.query(`
      SELECT s.*, g.name as group_name, g.subject, g.level
      FROM students s
      LEFT JOIN groups g ON s.group_id = g.id
      WHERE s.id = $1
    `, [studentId]);
    return result.rows[0];
  }

  async _getAttendanceData(studentId) {
    const result = await pool.query(`
      SELECT status, date, COUNT(*) as count
      FROM attendance
      WHERE student_id = $1 AND date >= CURRENT_DATE - INTERVAL '90 days'
      GROUP BY status, date
      ORDER BY date DESC
    `, [studentId]);
    return result.rows;
  }

  async _getPaymentData(studentId) {
    const result = await pool.query(`
      SELECT status, amount, payment_date, due_date
      FROM payments
      WHERE student_id = $1
      ORDER BY payment_date DESC
      LIMIT 10
    `, [studentId]);
    return result.rows;
  }

  async _getGroupData(groupId) {
    const result = await pool.query(`
      SELECT g.*, t.full_name as teacher_name
      FROM groups g
      LEFT JOIN teachers t ON g.teacher_id = t.id
      WHERE g.id = $1
    `, [groupId]);
    return result.rows[0];
  }

  async _getGroupStudents(groupId) {
    const result = await pool.query(`
      SELECT id, full_name, status, enrollment_date
      FROM students
      WHERE group_id = $1 AND status = 'Active'
    `, [groupId]);
    return result.rows;
  }

  async _getEnrollmentTrends(filters) {
    const result = await pool.query(`
      SELECT 
        DATE_TRUNC('month', enrollment_date) as month,
        COUNT(*) as enrollments
      FROM students
      WHERE enrollment_date >= CURRENT_DATE - INTERVAL '12 months'
      GROUP BY DATE_TRUNC('month', enrollment_date)
      ORDER BY month
    `);
    return result.rows;
  }

  async _getAttendanceTrends(filters) {
    const result = await pool.query(`
      SELECT 
        DATE_TRUNC('week', date) as week,
        status,
        COUNT(*) as count
      FROM attendance
      WHERE date >= CURRENT_DATE - INTERVAL '12 weeks'
      GROUP BY DATE_TRUNC('week', date), status
      ORDER BY week, status
    `);
    return result.rows;
  }

  async _getFinancialTrends(filters) {
    const result = await pool.query(`
      SELECT 
        DATE_TRUNC('month', payment_date) as month,
        SUM(amount) as total_income
      FROM payments
      WHERE payment_date >= CURRENT_DATE - INTERVAL '12 months'
        AND status = 'Paid'
      GROUP BY DATE_TRUNC('month', payment_date)
      ORDER BY month
    `);
    return result.rows;
  }

  async _getMonthlySummaryData(parameters) {
    const { month, year } = parameters;
    
    const studentsResult = await pool.query(`
      SELECT COUNT(*) as total_students,
             COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_students
      FROM students
    `);

    const paymentsResult = await pool.query(`
      SELECT SUM(amount) as total_income
      FROM payments
      WHERE EXTRACT(MONTH FROM payment_date) = $1 
        AND EXTRACT(YEAR FROM payment_date) = $2
        AND status = 'Paid'
    `, [month, year]);

    const attendanceResult = await pool.query(`
      SELECT 
        status,
        COUNT(*) as count
      FROM attendance
      WHERE EXTRACT(MONTH FROM date) = $1 
        AND EXTRACT(YEAR FROM date) = $2
      GROUP BY status
    `, [month, year]);

    return {
      students: studentsResult.rows[0],
      income: paymentsResult.rows[0],
      attendance: attendanceResult.rows
    };
  }

  async _getPerformanceData(parameters) {
    // تنفيذ جمع بيانات الأداء
    return {};
  }
}

module.exports = new AIService();

