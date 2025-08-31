const rateLimit = require('express-rate-limit');
const { Logger, securityLogger } = require('./logger');

/**
 * Rate limiting للطلبات العامة
 */
const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 100, // 100 طلب لكل IP
  message: {
    success: false,
    error: 'تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة لاحقاً',
    retryAfter: '15 دقيقة'
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req, res) => {
    securityLogger('RATE_LIMIT_EXCEEDED', req, {
      limit: 100,
      windowMs: 15 * 60 * 1000
    });
    res.status(429).json({
      success: false,
      error: 'تم تجاوز الحد المسموح من الطلبات، يرجى المحاولة لاحقاً',
      retryAfter: '15 دقيقة'
    });
  }
});

/**
 * Rate limiting صارم لتسجيل الدخول
 */
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 دقيقة
  max: 5, // 5 محاولات تسجيل دخول لكل IP
  message: {
    success: false,
    error: 'تم تجاوز عدد محاولات تسجيل الدخول المسموحة، يرجى المحاولة بعد 15 دقيقة',
    retryAfter: '15 دقيقة'
  },
  skipSuccessfulRequests: true, // لا تحسب المحاولات الناجحة
  handler: (req, res) => {
    securityLogger('LOGIN_RATE_LIMIT_EXCEEDED', req, {
      username: req.body?.username,
      attempts: 5
    });
    res.status(429).json({
      success: false,
      error: 'تم تجاوز عدد محاولات تسجيل الدخول المسموحة، يرجى المحاولة بعد 15 دقيقة',
      retryAfter: '15 دقيقة'
    });
  }
});

/**
 * Rate limiting للذكاء الاصطناعي
 */
const aiLimiter = rateLimit({
  windowMs: 60 * 1000, // دقيقة واحدة
  max: 10, // 10 طلبات AI لكل دقيقة
  message: {
    success: false,
    error: 'تم تجاوز الحد المسموح من طلبات الذكاء الاصطناعي، يرجى المحاولة لاحقاً'
  },
  handler: (req, res) => {
    securityLogger('AI_RATE_LIMIT_EXCEEDED', req);
    res.status(429).json({
      success: false,
      error: 'تم تجاوز الحد المسموح من طلبات الذكاء الاصطناعي، يرجى المحاولة لاحقاً'
    });
  }
});

/**
 * Rate limiting لرفع الملفات
 */
const uploadLimiter = rateLimit({
  windowMs: 60 * 1000, // دقيقة واحدة
  max: 20, // 20 ملف لكل دقيقة
  message: {
    success: false,
    error: 'تم تجاوز الحد المسموح من رفع الملفات، يرجى المحاولة لاحقاً'
  },
  handler: (req, res) => {
    securityLogger('UPLOAD_RATE_LIMIT_EXCEEDED', req);
    res.status(429).json({
      success: false,
      error: 'تم تجاوز الحد المسموح من رفع الملفات، يرجى المحاولة لاحقاً'
    });
  }
});

/**
 * كشف محاولات الهجوم المشبوهة
 */
const suspiciousActivityDetector = (req, res, next) => {
  const { ip, headers, url, method, body } = req;
  const userAgent = headers['user-agent'] || '';
  
  // قائمة بالأنماط المشبوهة
  const suspiciousPatterns = [
    /script/i,
    /javascript/i,
    /vbscript/i,
    /onload/i,
    /onerror/i,
    /eval\(/i,
    /union.*select/i,
    /drop.*table/i,
    /insert.*into/i,
    /update.*set/i,
    /delete.*from/i,
    /<script/i,
    /\.\.\//,
    /etc\/passwd/,
    /proc\/self/,
    /cmd\.exe/i,
    /powershell/i
  ];

  // فحص URL
  const urlSuspicious = suspiciousPatterns.some(pattern => pattern.test(url));
  
  // فحص البيانات المرسلة
  const bodySuspicious = body && typeof body === 'object' ? 
    JSON.stringify(body).match(suspiciousPatterns.join('|')) : false;

  // فحص User Agent المشبوه
  const suspiciousUserAgents = [
    /sqlmap/i,
    /nikto/i,
    /nessus/i,
    /burp/i,
    /nmap/i,
    /masscan/i,
    /zap/i
  ];
  
  const userAgentSuspicious = suspiciousUserAgents.some(pattern => pattern.test(userAgent));

  if (urlSuspicious || bodySuspicious || userAgentSuspicious) {
    securityLogger('SUSPICIOUS_ACTIVITY_DETECTED', req, {
      reason: {
        urlSuspicious,
        bodySuspicious: !!bodySuspicious,
        userAgentSuspicious
      },
      userAgent,
      body: body ? JSON.stringify(body).substring(0, 200) : null
    });

    return res.status(403).json({
      success: false,
      error: 'نشاط مشبوه تم رصده'
    });
  }

  next();
};

/**
 * حماية من CSRF
 */
const csrfProtection = (req, res, next) => {
  // تخطي GET requests
  if (req.method === 'GET') {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const allowedOrigins = [
    process.env.FRONTEND_URL,
    'http://localhost:3000',
    'http://localhost:5173'
  ].filter(Boolean);

  // التحقق من Origin header
  if (origin && !allowedOrigins.includes(origin)) {
    securityLogger('CSRF_ATTEMPT_DETECTED', req, { origin, allowedOrigins });
    
    return res.status(403).json({
      success: false,
      error: 'طلب غير مصرح به'
    });
  }

  next();
};

/**
 * حماية من SQL Injection
 */
const sqlInjectionProtection = (req, res, next) => {
  const sqlPatterns = [
    /(\b(SELECT|INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|EXEC|UNION)\b)/i,
    /(\b(OR|AND)\b.*=.*)/i,
    /(--|\/\*|\*\/)/,
    /(\b(SCRIPT|JAVASCRIPT|VBSCRIPT)\b)/i,
    /(\b(ONLOAD|ONERROR|ONCLICK)\b)/i
  ];

  const checkForSQLInjection = (obj, path = '') => {
    if (typeof obj === 'string') {
      return sqlPatterns.some(pattern => pattern.test(obj));
    }
    
    if (typeof obj === 'object' && obj !== null) {
      for (const [key, value] of Object.entries(obj)) {
        if (checkForSQLInjection(value, `${path}.${key}`)) {
          return true;
        }
      }
    }
    
    return false;
  };

  // فحص body, query, params
  const sources = [req.body, req.query, req.params];
  
  for (const source of sources) {
    if (checkForSQLInjection(source)) {
      securityLogger('SQL_INJECTION_ATTEMPT', req, {
        body: req.body,
        query: req.query,
        params: req.params
      });

      return res.status(400).json({
        success: false,
        error: 'بيانات غير صالحة'
      });
    }
  }

  next();
};

/**
 * حماية من XSS
 */
const xssProtection = (req, res, next) => {
  const xssPatterns = [
    /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
    /<iframe\b[^<]*(?:(?!<\/iframe>)<[^<]*)*<\/iframe>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /<img[^>]+src[^>]*=.*javascript:/gi,
    /<[^>]*\s+on\w+\s*=.*>/gi
  ];

  const sanitizeValue = (value) => {
    if (typeof value === 'string') {
      return xssPatterns.reduce((acc, pattern) => {
        return acc.replace(pattern, '');
      }, value);
    }
    return value;
  };

  const sanitizeObject = (obj) => {
    if (typeof obj === 'string') {
      return sanitizeValue(obj);
    }
    
    if (typeof obj === 'object' && obj !== null) {
      const sanitized = {};
      for (const [key, value] of Object.entries(obj)) {
        sanitized[key] = sanitizeObject(value);
      }
      return sanitized;
    }
    
    return obj;
  };

  // تنظيف البيانات
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  if (req.query) {
    req.query = sanitizeObject(req.query);
  }

  next();
};

/**
 * حماية من Path Traversal
 */
const pathTraversalProtection = (req, res, next) => {
  const { url, query, params, body } = req;
  
  const pathTraversalPatterns = [
    /\.\.\//g,
    /\.\.\\g,
    /%2e%2e%2f/gi,
    /%2e%2e%5c/gi,
    /\.\.%2f/gi,
    /\.\.%5c/gi
  ];

  const containsPathTraversal = (str) => {
    return pathTraversalPatterns.some(pattern => pattern.test(str));
  };

  // فحص URL
  if (containsPathTraversal(url)) {
    securityLogger('PATH_TRAVERSAL_ATTEMPT', req, { url });
    return res.status(400).json({
      success: false,
      error: 'طلب غير صالح'
    });
  }

  // فحص المعاملات
  const allParams = { ...query, ...params, ...body };
  
  for (const [key, value] of Object.entries(allParams)) {
    if (typeof value === 'string' && containsPathTraversal(value)) {
      securityLogger('PATH_TRAVERSAL_ATTEMPT', req, { key, value });
      return res.status(400).json({
        success: false,
        error: 'بيانات غير صالحة'
      });
    }
  }

  next();
};

/**
 * تسجيل محاولات الوصول المرفوضة
 */
const logFailedAccess = (req, res, next) => {
  const originalSend = res.send;
  
  res.send = function(data) {
    if (res.statusCode === 401 || res.statusCode === 403) {
      securityLogger('ACCESS_DENIED', req, {
        statusCode: res.statusCode,
        response: typeof data === 'string' ? data.substring(0, 200) : data
      });
    }
    
    originalSend.call(this, data);
  };

  next();
};

/**
 * حماية من Brute Force للحسابات
 */
const accountLockout = new Map();

const bruteForceProtection = (req, res, next) => {
  const { username } = req.body;
  const ip = req.ip;
  const key = `${username}_${ip}`;
  
  const now = Date.now();
  const lockoutDuration = 30 * 60 * 1000; // 30 دقيقة
  const maxAttempts = 5;
  
  if (!accountLockout.has(key)) {
    accountLockout.set(key, { attempts: 0, lastAttempt: now });
  }
  
  const record = accountLockout.get(key);
  
  // إعادة تعيين العداد بعد انتهاء فترة الحظر
  if (now - record.lastAttempt > lockoutDuration) {
    record.attempts = 0;
  }
  
  // فحص إذا كان الحساب محظور
  if (record.attempts >= maxAttempts) {
    const timeLeft = lockoutDuration - (now - record.lastAttempt);
    
    securityLogger('ACCOUNT_LOCKED', req, {
      username,
      attempts: record.attempts,
      timeLeft: Math.ceil(timeLeft / 1000 / 60)
    });
    
    return res.status(423).json({
      success: false,
      error: `الحساب محظور مؤقتاً. يرجى المحاولة بعد ${Math.ceil(timeLeft / 1000 / 60)} دقيقة`,
      lockedUntil: new Date(record.lastAttempt + lockoutDuration).toISOString()
    });
  }
  
  // تسجيل المحاولة الفاشلة بعد معالجة الطلب
  const originalSend = res.send;
  res.send = function(data) {
    if (res.statusCode === 401) {
      record.attempts++;
      record.lastAttempt = now;
      
      securityLogger('FAILED_LOGIN_ATTEMPT', req, {
        username,
        attempts: record.attempts,
        maxAttempts
      });
    } else if (res.statusCode === 200) {
      // إعادة تعيين العداد عند النجاح
      record.attempts = 0;
    }
    
    originalSend.call(this, data);
  };
  
  next();
};

/**
 * تنظيف سجلات Brute Force القديمة
 */
setInterval(() => {
  const now = Date.now();
  const cleanupThreshold = 60 * 60 * 1000; // ساعة واحدة
  
  for (const [key, record] of accountLockout.entries()) {
    if (now - record.lastAttempt > cleanupThreshold) {
      accountLockout.delete(key);
    }
  }
}, 60 * 60 * 1000); // تنظيف كل ساعة

module.exports = {
  generalLimiter,
  loginLimiter,
  aiLimiter,
  uploadLimiter,
  suspiciousActivityDetector,
  csrfProtection,
  sqlInjectionProtection,
  xssProtection,
  pathTraversalProtection,
  logFailedAccess,
  bruteForceProtection
};

