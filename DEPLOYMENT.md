# 🚀 دليل النشر - ISCHOOLGO Management System

دليل شامل لنشر نظام ISCHOOLGO في بيئات مختلفة.

## 📋 جدول المحتويات

1. [متطلبات النشر](#متطلبات-النشر)
2. [النشر المحلي للتطوير](#النشر-المحلي-للتطوير)
3. [النشر باستخدام Docker](#النشر-باستخدام-docker)
4. [النشر في الإنتاج](#النشر-في-الإنتاج)
5. [إعدادات الأمان](#إعدادات-الأمان)
6. [المراقبة والصيانة](#المراقبة-والصيانة)
7. [استكشاف الأخطاء](#استكشاف-الأخطاء)

## 🔧 متطلبات النشر

### الحد الأدنى للمتطلبات

- **CPU**: 2 cores
- **RAM**: 4GB
- **Storage**: 20GB SSD
- **OS**: Ubuntu 20.04+ / CentOS 8+ / Debian 11+
- **Network**: اتصال إنترنت مستقر

### المتطلبات الموصى بها للإنتاج

- **CPU**: 4+ cores
- **RAM**: 8GB+
- **Storage**: 50GB+ SSD
- **OS**: Ubuntu 22.04 LTS
- **Network**: Bandwidth 100Mbps+

### البرامج المطلوبة

```bash
# Node.js 18+
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Docker & Docker Compose
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
sudo curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
sudo chmod +x /usr/local/bin/docker-compose

# PostgreSQL (إذا لم تستخدم Docker)
sudo apt update
sudo apt install postgresql postgresql-contrib

# Git
sudo apt install git

# Nginx (للإنتاج)
sudo apt install nginx
```

## 🏠 النشر المحلي للتطوير

### 1. إعداد البيئة

```bash
# استنساخ المشروع
git clone https://github.com/your-repo/ischoolgo-system.git
cd ischoolgo-system

# إعداد متغيرات البيئة
cp .env.example .env
cp .env.example .env.local

# تحديث المتغيرات (مطلوب)
nano .env
nano .env.local
```

### 2. إعداد قاعدة البيانات

```bash
# إنشاء قاعدة البيانات
sudo -u postgres createdb ischoolgo_db
sudo -u postgres createuser ischoolgo_user
sudo -u postgres psql -c "ALTER USER ischoolgo_user WITH PASSWORD 'your_password';"
sudo -u postgres psql -c "GRANT ALL PRIVILEGES ON DATABASE ischoolgo_db TO ischoolgo_user;"

# تطبيق Schema
sudo -u postgres psql -d ischoolgo_db -f server/database/schema.sql
sudo -u postgres psql -d ischoolgo_db -f server/database/seed.sql
```

### 3. تشغيل Backend

```bash
cd server
npm install
npm run dev
```

### 4. تشغيل Frontend

```bash
# في terminal جديد
npm install
npm run dev
```

### 5. التحقق من التشغيل

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Health Check: http://localhost:3001/health

## 🐳 النشر باستخدام Docker

### النشر السريع

```bash
# نسخ المشروع
git clone https://github.com/your-repo/ischoolgo-system.git
cd ischoolgo-system

# إعداد متغيرات البيئة
cp .env.example .env
# تحديث .env بالقيم الصحيحة

# تشغيل النظام
./scripts/deploy.sh
```

### النشر اليدوي

```bash
# بناء الصور
docker-compose build

# تشغيل الخدمات
docker-compose up -d

# فحص حالة الخدمات
docker-compose ps
docker-compose logs -f
```

### إيقاف النظام

```bash
# إيقاف مؤقت
docker-compose stop

# إيقاف وحذف الحاويات
docker-compose down

# إيقاف وحذف البيانات (احذر!)
docker-compose down -v
```

## 🏭 النشر في الإنتاج

### 1. إعداد الخادم

```bash
# تحديث النظام
sudo apt update && sudo apt upgrade -y

# تثبيت المتطلبات
sudo apt install -y curl wget git ufw fail2ban

# إعداد Firewall
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable

# إعداد Fail2Ban
sudo systemctl enable fail2ban
sudo systemctl start fail2ban
```

### 2. إعداد SSL/TLS

```bash
# تثبيت Certbot
sudo apt install certbot python3-certbot-nginx

# الحصول على شهادة SSL
sudo certbot --nginx -d yourdomain.com -d www.yourdomain.com

# تجديد تلقائي
sudo crontab -e
# إضافة: 0 12 * * * /usr/bin/certbot renew --quiet
```

### 3. إعداد Nginx

```bash
# إنشاء ملف التكوين
sudo nano /etc/nginx/sites-available/ischoolgo

# محتوى الملف:
server {
    listen 80;
    server_name yourdomain.com www.yourdomain.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name yourdomain.com www.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/yourdomain.com/privkey.pem;

    # Security headers
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header X-Content-Type-Options "nosniff" always;

    # Frontend
    location / {
        proxy_pass http://localhost:80;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # API
    location /api/ {
        proxy_pass http://localhost:3001/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}

# تفعيل الموقع
sudo ln -s /etc/nginx/sites-available/ischoolgo /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

### 4. النشر باستخدام Docker Compose للإنتاج

```bash
# إعداد متغيرات البيئة للإنتاج
cp .env.example .env
nano .env

# تحديث القيم التالية:
NODE_ENV=production
DB_PASSWORD=strong_production_password
JWT_SECRET=very-strong-jwt-secret-for-production
REDIS_PASSWORD=strong_redis_password
FRONTEND_URL=https://yourdomain.com

# تشغيل النظام للإنتاج
docker-compose -f docker-compose.prod.yml up -d

# فحص الحالة
docker-compose -f docker-compose.prod.yml ps
docker-compose -f docker-compose.prod.yml logs -f
```

### 5. إعداد النسخ الاحتياطي التلقائي

```bash
# إضافة cron job للنسخ الاحتياطي
sudo crontab -e

# إضافة السطر التالي للنسخ الاحتياطي اليومي في 2:00 صباحاً
0 2 * * * /path/to/ischoolgo-system/scripts/backup.sh

# إعداد تنظيف logs
0 3 * * 0 find /path/to/ischoolgo-system/server/logs -name "*.log" -mtime +30 -delete
```

## 🔐 إعدادات الأمان

### 1. أمان قاعدة البيانات

```sql
-- إنشاء مستخدم محدود الصلاحيات
CREATE USER ischoolgo_app WITH PASSWORD 'strong_password';
GRANT CONNECT ON DATABASE ischoolgo_db TO ischoolgo_app;
GRANT USAGE ON SCHEMA public TO ischoolgo_app;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ischoolgo_app;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ischoolgo_app;

-- تأمين PostgreSQL
sudo nano /etc/postgresql/15/main/postgresql.conf
# listen_addresses = 'localhost'

sudo nano /etc/postgresql/15/main/pg_hba.conf
# local   all             all                                     md5
# host    all             all             127.0.0.1/32            md5
```

### 2. أمان النظام

```bash
# تحديث كلمات المرور الافتراضية
# يجب تغيير كلمات المرور الافتراضية في قاعدة البيانات

# إعداد Firewall متقدم
sudo ufw deny from any to any port 5432  # PostgreSQL
sudo ufw deny from any to any port 6379  # Redis
sudo ufw allow from 127.0.0.1 to any port 5432
sudo ufw allow from 127.0.0.1 to any port 6379

# مراقبة محاولات الاختراق
sudo fail2ban-client status
sudo fail2ban-client status sshd
```

### 3. أمان التطبيق

```bash
# تحديث متغيرات البيئة الحساسة
JWT_SECRET=$(openssl rand -base64 64)
DB_PASSWORD=$(openssl rand -base64 32)
REDIS_PASSWORD=$(openssl rand -base64 32)

# تأمين ملفات التكوين
chmod 600 .env
chown root:root .env
```

## 📊 المراقبة والصيانة

### 1. مراقبة الخدمات

```bash
# فحص حالة Docker
docker-compose ps
docker stats

# مراقبة استخدام الموارد
htop
df -h
free -h

# فحص logs
docker-compose logs -f --tail=100 backend
docker-compose logs -f --tail=100 database
```

### 2. النسخ الاحتياطي والاستعادة

```bash
# نسخ احتياطي يدوي
./scripts/backup.sh

# استعادة من نسخة احتياطية
sudo -u postgres psql -d ischoolgo_db < /path/to/backup.sql

# نسخ احتياطي للملفات المرفوعة
tar -czf uploads_backup_$(date +%Y%m%d).tar.gz server/uploads/
```

### 3. تحديث النظام

```bash
# إيقاف النظام
docker-compose down

# تحديث الكود
git pull origin main

# إعادة بناء الصور
docker-compose build --no-cache

# تشغيل النظام
docker-compose up -d

# فحص الحالة
docker-compose ps
```

### 4. تنظيف النظام

```bash
# تنظيف Docker
docker system prune -a
docker volume prune

# تنظيف logs
find server/logs -name "*.log" -mtime +30 -delete

# تنظيف ملفات مؤقتة
find server/uploads/temp -type f -mtime +1 -delete
```

## 🔍 استكشاف الأخطاء

### مشاكل شائعة وحلولها

#### 1. فشل الاتصال بقاعدة البيانات

```bash
# فحص حالة PostgreSQL
sudo systemctl status postgresql
docker-compose exec database pg_isready -U ischoolgo_user

# فحص الاتصال
psql -h localhost -U ischoolgo_user -d ischoolgo_db

# إعادة تشغيل قاعدة البيانات
docker-compose restart database
```

#### 2. مشاكل في الذكاء الاصطناعي

```bash
# فحص API key
curl -H "Authorization: Bearer $GEMINI_API_KEY" \
     https://generativelanguage.googleapis.com/v1/models

# فحص logs
docker-compose logs backend | grep -i gemini
```

#### 3. مشاكل الأداء

```bash
# مراقبة استخدام الموارد
docker stats

# فحص استعلامات قاعدة البيانات البطيئة
sudo -u postgres psql -d ischoolgo_db -c "
SELECT query, mean_time, calls 
FROM pg_stat_statements 
ORDER BY mean_time DESC 
LIMIT 10;"
```

#### 4. مشاكل الشبكة

```bash
# فحص المنافذ
netstat -tlnp | grep -E '(3001|5432|6379)'

# فحص اتصال Docker network
docker network ls
docker network inspect ischoolgo-network
```

### Logs مفيدة

```bash
# جميع logs النظام
docker-compose logs -f

# Backend logs فقط
docker-compose logs -f backend

# Database logs
docker-compose logs -f database

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# System logs
sudo journalctl -f -u docker
```

## 📈 تحسين الأداء

### 1. تحسين قاعدة البيانات

```sql
-- إنشاء فهارس للاستعلامات السريعة
CREATE INDEX idx_students_phone ON students(phone_number);
CREATE INDEX idx_payments_date ON payments(payment_date);
CREATE INDEX idx_attendance_date ON attendance(date);

-- تحليل الأداء
ANALYZE;

-- فحص استخدام الفهارس
SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch 
FROM pg_stat_user_indexes 
ORDER BY idx_scan DESC;
```

### 2. تحسين Docker

```yaml
# في docker-compose.yml
services:
  backend:
    deploy:
      resources:
        limits:
          memory: 1G
          cpus: '1.0'
        reservations:
          memory: 512M
          cpus: '0.5'
```

### 3. تحسين Nginx

```nginx
# في nginx.conf
worker_processes auto;
worker_connections 1024;

# تفعيل ضغط gzip
gzip on;
gzip_vary on;
gzip_min_length 1024;
gzip_types text/plain text/css application/json application/javascript;

# تحسين التخزين المؤقت
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## 🚨 خطة الطوارئ

### في حالة فشل النظام

1. **فحص سريع**
   ```bash
   docker-compose ps
   docker-compose logs --tail=50
   ```

2. **إعادة تشغيل سريعة**
   ```bash
   docker-compose restart
   ```

3. **استعادة من نسخة احتياطية**
   ```bash
   docker-compose down
   # استعادة قاعدة البيانات
   sudo -u postgres psql -d ischoolgo_db < latest_backup.sql
   docker-compose up -d
   ```

4. **التواصل مع الدعم**
   - جمع logs: `docker-compose logs > system_logs.txt`
   - إرسال تفاصيل المشكلة مع logs

---

**هذا الدليل يغطي جميع جوانب النشر والصيانة. للمساعدة الإضافية، راجع README.md أو تواصل مع فريق الدعم.**

