const { Pool } = require('pg');
require('dotenv').config();

// إعدادات قاعدة البيانات
const dbConfig = {
  user: process.env.DB_USER || 'ischoolgo_user',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'ischoolgo_db',
  password: process.env.DB_PASSWORD || 'ischoolgo_pass123',
  port: process.env.DB_PORT || 5432,
  
  // إعدادات الاتصال
  max: 20, // الحد الأقصى لعدد الاتصالات في المجموعة
  idleTimeoutMillis: 30000, // مهلة انتظار الاتصال الخامل
  connectionTimeoutMillis: 2000, // مهلة انتظار الاتصال الجديد
  
  // إعدادات SSL (للإنتاج)
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
};

// إنشاء مجموعة الاتصالات
const pool = new Pool(dbConfig);

// معالجة الأخطاء
pool.on('error', (err, client) => {
  console.error('خطأ غير متوقع في عميل قاعدة البيانات:', err);
  process.exit(-1);
});

// اختبار الاتصال
pool.on('connect', () => {
  console.log('✅ تم الاتصال بقاعدة البيانات بنجاح');
});

// دالة لاختبار الاتصال
const testConnection = async () => {
  try {
    const client = await pool.connect();
    const result = await client.query('SELECT NOW()');
    console.log('🔗 اختبار الاتصال بقاعدة البيانات:', result.rows[0].now);
    client.release();
    return true;
  } catch (error) {
    console.error('❌ فشل في الاتصال بقاعدة البيانات:', error.message);
    return false;
  }
};

module.exports = pool;