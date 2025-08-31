const fs = require('fs');
const path = require('path');

// إنشاء مجلد logs إذا لم يكن موجوداً
const logsDir = path.join(__dirname, '../logs');
if (!fs.existsSync(logsDir)) {
  fs.mkdirSync(logsDir, { recursive: true });
}

/**
 * تسجيل الأحداث في ملفات منفصلة
 */
const logToFile = (level, message, metadata = {}) => {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    message,
    ...metadata
  };

  const logString = JSON.stringify(logEntry) + '\n';
  
  // تحديد ملف اللوج حسب المستوى
  const logFile = path.join(logsDir, `${level}.log`);
  
  // كتابة في ملف اللوج العام أيضاً
  const generalLogFile = path.join(logsDir, 'app.log');
  
  try {
    fs.appendFileSync(logFile, logString);
    fs.appendFileSync(generalLogFile, logString);
  } catch (error) {
    console.error('فشل في كتابة اللوج:', error);
  }
};

/**
 * Logger class للاستخدام في التطبيق
 */
class Logger {
  static info(message, metadata = {}) {
    console.log(`ℹ️  ${message}`, metadata);
    logToFile('info', message, metadata);
  }

  static warn(message, metadata = {}) {
    console.warn(`⚠️  ${message}`, metadata);
    logToFile('warn', message, metadata);
  }

  static error(message, metadata = {}) {
    console.error(`❌ ${message}`, metadata);
    logToFile('error', message, metadata);
  }

  static debug(message, metadata = {}) {
    if (process.env.NODE_ENV === 'development') {
      console.debug(`🐛 ${message}`, metadata);
      logToFile('debug', message, metadata);
    }
  }

  static security(message, metadata = {}) {
    console.warn(`🔒 SECURITY: ${message}`, metadata);
    logToFile('security', message, metadata);
  }

  static audit(action, userId, metadata = {}) {
    const auditMessage = `المستخدم ${userId} قام بـ ${action}`;
    console.log(`📋 AUDIT: ${auditMessage}`, metadata);
    logToFile('audit', auditMessage, { userId, action, ...metadata });
  }
}

/**
 * Middleware لتسجيل الطلبات HTTP
 */
const requestLogger = (req, res, next) => {
  const startTime = Date.now();
  const { method, url, ip, headers } = req;
  
  // تسجيل بداية الطلب
  Logger.info(`طلب جديد: ${method} ${url}`, {
    ip,
    userAgent: headers['user-agent'],
    referer: headers.referer,
    userId: req.user?.id
  });

  // تسجيل نهاية الطلب
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - startTime;
    const { statusCode } = res;
    
    const logLevel = statusCode >= 400 ? 'warn' : 'info';
    const message = `استجابة: ${method} ${url} - ${statusCode} (${duration}ms)`;
    
    Logger[logLevel](message, {
      method,
      url,
      statusCode,
      duration,
      ip,
      userId: req.user?.id,
      responseSize: data ? data.length : 0
    });

    originalSend.call(this, data);
  };

  next();
};

/**
 * Middleware لتسجيل الأخطاء
 */
const errorLogger = (err, req, res, next) => {
  const { method, url, ip, user } = req;
  
  Logger.error(`خطأ في الطلب: ${method} ${url}`, {
    error: err.message,
    stack: err.stack,
    ip,
    userId: user?.id,
    method,
    url,
    body: req.body,
    query: req.query,
    params: req.params
  });

  next(err);
};

/**
 * Middleware لتسجيل أحداث الأمان
 */
const securityLogger = (event, req, metadata = {}) => {
  const { ip, headers, user } = req;
  
  Logger.security(`حدث أمني: ${event}`, {
    ip,
    userAgent: headers['user-agent'],
    userId: user?.id,
    ...metadata
  });
};

/**
 * Middleware لتسجيل عمليات التدقيق
 */
const auditLogger = (action) => {
  return (req, res, next) => {
    const { user, body, params, query } = req;
    
    // تسجيل العملية بعد نجاحها
    const originalSend = res.send;
    res.send = function(data) {
      if (res.statusCode < 400) {
        Logger.audit(action, user?.id || 'غير معروف', {
          ip: req.ip,
          method: req.method,
          url: req.url,
          body: body,
          params: params,
          query: query,
          timestamp: new Date().toISOString()
        });
      }
      originalSend.call(this, data);
    };

    next();
  };
};

/**
 * تنظيف ملفات اللوج القديمة
 */
const cleanOldLogs = () => {
  const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 يوم
  const now = Date.now();

  try {
    const files = fs.readdirSync(logsDir);
    
    files.forEach(file => {
      const filePath = path.join(logsDir, file);
      const stats = fs.statSync(filePath);
      
      if (now - stats.mtime.getTime() > maxAge) {
        fs.unlinkSync(filePath);
        Logger.info(`تم حذف ملف اللوج القديم: ${file}`);
      }
    });
  } catch (error) {
    Logger.error('فشل في تنظيف ملفات اللوج القديمة', { error: error.message });
  }
};

/**
 * إعداد تنظيف دوري لملفات اللوج
 */
const setupLogCleanup = () => {
  // تنظيف يومي في منتصف الليل
  const cleanupInterval = 24 * 60 * 60 * 1000; // 24 ساعة
  
  setInterval(() => {
    cleanOldLogs();
  }, cleanupInterval);
  
  // تنظيف فوري عند بدء التطبيق
  cleanOldLogs();
};

/**
 * إحصائيات اللوج
 */
const getLogStats = () => {
  try {
    const files = fs.readdirSync(logsDir);
    const stats = {};
    
    files.forEach(file => {
      const filePath = path.join(logsDir, file);
      const fileStats = fs.statSync(filePath);
      const content = fs.readFileSync(filePath, 'utf8');
      const lines = content.split('\n').filter(line => line.trim());
      
      stats[file] = {
        size: fileStats.size,
        lines: lines.length,
        lastModified: fileStats.mtime,
        created: fileStats.birthtime
      };
    });
    
    return stats;
  } catch (error) {
    Logger.error('فشل في الحصول على إحصائيات اللوج', { error: error.message });
    return {};
  }
};

/**
 * البحث في ملفات اللوج
 */
const searchLogs = (query, logType = 'app', limit = 100) => {
  try {
    const logFile = path.join(logsDir, `${logType}.log`);
    
    if (!fs.existsSync(logFile)) {
      return [];
    }
    
    const content = fs.readFileSync(logFile, 'utf8');
    const lines = content.split('\n').filter(line => line.trim());
    
    const results = lines
      .filter(line => line.includes(query))
      .slice(-limit)
      .map(line => {
        try {
          return JSON.parse(line);
        } catch {
          return { raw: line };
        }
      });
    
    return results.reverse(); // الأحدث أولاً
  } catch (error) {
    Logger.error('فشل في البحث في ملفات اللوج', { error: error.message, query, logType });
    return [];
  }
};

// بدء تنظيف اللوج التلقائي
setupLogCleanup();

module.exports = {
  Logger,
  requestLogger,
  errorLogger,
  securityLogger,
  auditLogger,
  getLogStats,
  searchLogs,
  cleanOldLogs
};

