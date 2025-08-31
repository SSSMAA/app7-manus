const express = require('express');
const aiController = require('../controllers/aiController');
const { authenticateToken, requireManagement, requireRole } = require('../middleware/auth');

const router = express.Router();

// تحليل ذكي للطلاب
router.get('/student/:studentId/analytics', 
  authenticateToken, 
  requireRole(['Admin', 'Director', 'HeadTrainer', 'Teacher', 'Agent']),
  aiController.getStudentAnalytics
);

// تحليل ذكي للمجموعات
router.get('/group/:groupId/analytics',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer', 'Teacher']),
  aiController.getGroupAnalytics
);

// مساعد ذكي للدردشة
router.post('/chat',
  authenticateToken,
  aiController.chatAssistant
);

// توليد تقارير ذكية
router.post('/reports/generate',
  authenticateToken,
  requireManagement,
  aiController.generateReport
);

// التنبؤ بالطلاب المعرضين للانسحاب
router.get('/students/at-risk',
  authenticateToken,
  requireRole(['Admin', 'Director', 'HeadTrainer']),
  aiController.predictAtRiskStudents
);

// Smart Dashboard Analysis (للتوافق مع الكود الموجود)
router.post('/dashboard-analysis', authenticateToken, async (req, res) => {
  try {
    // Get KPIs from database
    const revenueResult = await pool.query('SELECT SUM(amount) as total FROM payments WHERE status = $1', ['Paid']);
    const expensesResult = await pool.query('SELECT SUM(amount) as total FROM expenses WHERE status = $1', ['Approved']);
    const studentsResult = await pool.query('SELECT COUNT(*) as total FROM students WHERE status = $1', ['Active']);
    const visitorsResult = await pool.query('SELECT COUNT(*) as total FROM visitors');

    const totalRevenue = parseFloat(revenueResult.rows[0].total || 0);
    const totalExpenses = parseFloat(expensesResult.rows[0].total || 0);
    const activeStudents = parseInt(studentsResult.rows[0].total || 0);
    const totalVisitors = parseInt(visitorsResult.rows[0].total || 0);
    const netProfit = totalRevenue - totalExpenses;

    const prompt = `
      أنت محلل أعمال خبير لمركز تعليمي يسمى ISCHOOLGO.
      قم بتحليل هذه المؤشرات وقدم ملخصاً موجزاً وتوصيات ذكية قابلة للتنفيذ باللغة العربية.
      - إجمالي الإيرادات: ${totalRevenue} ريال
      - إجمالي المصروفات: ${totalExpenses} ريال
      - صافي الربح: ${netProfit} ريال
      - الطلاب النشطون: ${activeStudents}
      - إجمالي الزوار: ${totalVisitors}
      
      قم بتنظيم ردك مع عناوين "### تحليل الأداء" و "### توصيات ذكية للتحسين".
    `;

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const analysis = result.response.text();

    res.json({ 
      success: true,
      analysis 
    });
  } catch (error) {
    console.error('AI Dashboard Analysis error:', error);
    res.status(500).json({ 
      success: false,
      error: 'فشل في إنشاء التحليل' 
    });
  }
});

// Smart Assistant (للتوافق مع الكود الموجود)
router.post('/assistant', authenticateToken, async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || query.trim().length === 0) {
      return res.status(400).json({ 
        success: false,
        error: 'الاستفسار مطلوب' 
      });
    }

    // Get context data from database
    const pool = require('../config/database');
    const studentsResult = await pool.query('SELECT COUNT(*) as total FROM students WHERE status = $1', ['Active']);
    const visitorsResult = await pool.query('SELECT COUNT(*) as total FROM visitors');
    const revenueResult = await pool.query('SELECT SUM(amount) as total FROM payments WHERE status = $1', ['Paid']);

    const totalStudents = parseInt(studentsResult.rows[0].total || 0);
    const totalVisitors = parseInt(visitorsResult.rows[0].total || 0);
    const totalRevenue = parseFloat(revenueResult.rows[0].total || 0);

    const prompt = `أنت مساعد ذكي لنظام ISCHOOLGO. بناءً على هذه البيانات، أجب على سؤال المستخدم باللغة العربية.
    البيانات:
    - إجمالي الطلاب النشطين: ${totalStudents}
    - إجمالي الزوار: ${totalVisitors}
    - إجمالي الإيرادات: ${totalRevenue} ريال
    سؤال المستخدم: "${query}"
    `;

    const { GoogleGenerativeAI } = require('@google/generative-ai');
    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });
    const result = await model.generateContent(prompt);
    const answer = result.response.text();

    res.json({ 
      success: true,
      answer 
    });
  } catch (error) {
    console.error('AI Assistant error:', error);
    res.status(500).json({ 
      success: false,
      error: 'فشل في معالجة الاستفسار' 
    });
  }
});

module.exports = router;