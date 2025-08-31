# مرحلة البناء
FROM node:18-alpine as build

WORKDIR /app

# نسخ ملفات package.json
COPY package*.json ./

# تثبيت dependencies
RUN npm ci

# نسخ كود المصدر
COPY . .

# بناء التطبيق للإنتاج
RUN npm run build

# مرحلة الإنتاج
FROM nginx:alpine

# نسخ ملفات البناء إلى nginx
COPY --from=build /app/dist /usr/share/nginx/html

# نسخ إعدادات nginx المخصصة
COPY nginx.conf /etc/nginx/conf.d/default.conf

# كشف المنفذ
EXPOSE 80

# فحص صحة التطبيق
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

# تشغيل nginx
CMD ["nginx", "-g", "daemon off;"]

