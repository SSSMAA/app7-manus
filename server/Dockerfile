# استخدام Node.js 18 Alpine للحصول على حجم أصغر
FROM node:18-alpine

# تعيين مجلد العمل
WORKDIR /app

# نسخ ملفات package.json و package-lock.json
COPY package*.json ./

# تثبيت dependencies
RUN npm ci --only=production && npm cache clean --force

# إنشاء مستخدم غير root للأمان
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nodejs -u 1001

# نسخ كود التطبيق
COPY . .

# إنشاء مجلدات مطلوبة
RUN mkdir -p uploads logs && \
    chown -R nodejs:nodejs /app

# التبديل للمستخدم nodejs
USER nodejs

# كشف المنفذ
EXPOSE 3001

# متغيرات البيئة الافتراضية
ENV NODE_ENV=production
ENV PORT=3001

# فحص صحة التطبيق
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node healthcheck.js

# تشغيل التطبيق
CMD ["node", "app.js"]

