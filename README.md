# 🎓 ISCHOOLGO Management System

نظام إدارة تعليمي شامل ومتكامل مع الذكاء الاصطناعي لإدارة المؤسسات التعليمية.

<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

## 📋 نظرة عامة

ISCHOOLGO هو نظام إدارة تعليمي احترافي مصمم خصيصاً للمؤسسات التعليمية في المنطقة العربية. يوفر النظام حلولاً متكاملة لإدارة الطلاب، المدرسين، المدفوعات، الحضور، والتسويق مع دعم كامل للذكاء الاصطناعي.

### ✨ الميزات الرئيسية

- 🎯 **إدارة شاملة**: طلاب، مدرسين، مجموعات، مدفوعات
- 🤖 **ذكاء اصطناعي**: تحليلات ذكية ومساعد AI مدمج مع Google Gemini
- 🔐 **أمان متقدم**: مصادقة JWT، تشفير، حماية من الهجمات
- 📊 **تقارير تفاعلية**: لوحات تحكم ذكية وتقارير مفصلة
- 📱 **تصميم متجاوب**: يعمل على جميع الأجهزة
- 🌐 **دعم اللغة العربية**: واجهة عربية كاملة
- 🔄 **نظام أدوار**: 6 أدوار مختلفة مع صلاحيات محددة
- 📁 **إدارة الملفات**: رفع وإدارة الوثائق والصور
- 🔔 **إشعارات ذكية**: تنبيهات تلقائية للأحداث المهمة

### 🎭 الأدوار المدعومة

1. **👑 Admin**: صلاحيات كاملة لإدارة النظام
2. **🏢 Director**: إدارة عامة للمؤسسة
3. **📈 Marketer**: إدارة الحملات التسويقية والزوار
4. **👨‍🏫 Head Trainer**: إشراف على المدرسين والمجموعات
5. **🤝 Agent**: إدارة الطلاب والمدفوعات
6. **👩‍🏫 Teacher**: إدارة الحضور والمجموعات المخصصة

## 🏗️ البنية التقنية

### Frontend
- **React 18** مع TypeScript
- **Tailwind CSS** للتصميم
- **Vite** كأداة بناء سريعة
- **Lucide Icons** للأيقونات
- **Recharts** للرسوم البيانية

### Backend
- **Node.js** مع Express.js
- **PostgreSQL** كقاعدة بيانات رئيسية
- **JWT** للمصادقة والأذونات
- **Google Gemini AI** للذكاء الاصطناعي
- **Multer** لرفع الملفات
- **bcryptjs** لتشفير كلمات المرور

### DevOps & Deployment
- **Docker** و **Docker Compose**
- **Nginx** كـ Reverse Proxy
- **Redis** للتخزين المؤقت
- **PostgreSQL** مع النسخ الاحتياطي التلقائي

## 🚀 التثبيت والتشغيل

### المتطلبات الأساسية

- Node.js 18+ 
- Docker & Docker Compose
- PostgreSQL 15+ (إذا لم تستخدم Docker)
- Git

### التثبيت السريع

```bash
# استنساخ المشروع
git clone https://github.com/your-repo/ischoolgo-system.git
cd ischoolgo-system

# نسخ ملف متغيرات البيئة
cp .env.example .env

# تحديث متغيرات البيئة (مطلوب)
nano .env

# تشغيل النظام باستخدام Docker
./scripts/deploy.sh
```

### التشغيل اليدوي للتطوير

#### 1. إعداد قاعدة البيانات

```bash
# تثبيت PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# إنشاء قاعدة البيانات
sudo -u postgres createdb ischoolgo_db
sudo -u postgres createuser ischoolgo_user

# تطبيق Schema
sudo -u postgres psql -d ischoolgo_db -f server/database/schema.sql
sudo -u postgres psql -d ischoolgo_db -f server/database/seed.sql
```

#### 2. تشغيل Backend

```bash
cd server
npm install
cp .env.example .env
# تحديث متغيرات البيئة في .env
npm start
```

#### 3. تشغيل Frontend

```bash
npm install
cp .env.example .env.local
# تحديث VITE_GEMINI_API_KEY في .env.local
npm run dev
```

## ⚙️ التكوين

### متغيرات البيئة المطلوبة

```env
# قاعدة البيانات
DB_HOST=localhost
DB_PORT=5432
DB_NAME=ischoolgo_db
DB_USER=ischoolgo_user
DB_PASSWORD=your_secure_password

# JWT Secret
JWT_SECRET=your-super-secret-jwt-key

# Google Gemini AI
GEMINI_API_KEY=your-gemini-api-key
VITE_GEMINI_API_KEY=your-gemini-api-key

# Frontend URL
FRONTEND_URL=http://localhost:3000
VITE_API_URL=http://localhost:3001/api
```

### الحصول على Gemini API Key

1. اذهب إلى [Google AI Studio](https://ai.studio/)
2. قم بتسجيل الدخول بحساب Google
3. انشئ API Key جديد
4. انسخ المفتاح وضعه في ملف `.env`

## 📖 دليل الاستخدام

### تسجيل الدخول

1. افتح المتصفح واذهب إلى `http://localhost:3000`
2. استخدم بيانات الدخول الافتراضية:
   - **Admin**: `admin` / `admin123`
   - **Director**: `director` / `director123`
   - **Marketer**: `marketer` / `marketer123`

### إدارة الطلاب

1. انتقل إلى قسم "الطلاب"
2. اضغط "إضافة طالب جديد"
3. املأ البيانات المطلوبة
4. احفظ البيانات

### إدارة المدفوعات

1. انتقل إلى قسم "المدفوعات"
2. اختر الطالب من القائمة
3. أدخل مبلغ الدفع وطريقة الدفع
4. ارفع إيصال الدفع (اختياري)

### استخدام الذكاء الاصطناعي

1. انتقل إلى قسم "الذكاء الاصطناعي"
2. اختر نوع التحليل المطلوب
3. اطرح أسئلتك على المساعد الذكي
4. احصل على تحليلات وتوصيات ذكية

## 🐳 النشر باستخدام Docker

### للتطوير

```bash
docker-compose up -d
```

### للإنتاج

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### مراقبة الخدمات

```bash
# عرض حالة الخدمات
docker-compose ps

# عرض logs
docker-compose logs -f backend

# إعادة تشغيل خدمة
docker-compose restart backend
```

## 📊 المراقبة والصيانة

### النسخ الاحتياطي

```bash
# نسخ احتياطي يدوي
./scripts/backup.sh

# النسخ الاحتياطي التلقائي (يومياً في 2:00 صباحاً)
# يتم تلقائياً عبر cron job
```

### مراقبة الأداء

- **Health Checks**: `/api/health`
- **System Logs**: `docker-compose logs`
- **Database Monitoring**: PostgreSQL built-in tools
- **File Storage**: Monitor `uploads/` directory

## 🔍 استكشاف الأخطاء

### مشاكل شائعة

#### 1. فشل الاتصال بقاعدة البيانات

```bash
# فحص حالة قاعدة البيانات
docker-compose exec database pg_isready -U ischoolgo_user

# إعادة تشغيل قاعدة البيانات
docker-compose restart database
```

#### 2. مشاكل في الذكاء الاصطناعي

- تأكد من صحة `GEMINI_API_KEY`
- فحص حدود API المتاحة
- مراجعة logs: `docker-compose logs backend`

#### 3. مشاكل رفع الملفات

- فحص صلاحيات مجلد `uploads/`
- التأكد من حجم الملف (الحد الأقصى 10MB)
- فحص أنواع الملفات المسموحة

## 🔧 API Documentation

### Authentication

```http
POST /api/auth/login
Content-Type: application/json

{
  "username": "admin",
  "password": "admin123"
}
```

### Students Management

```http
# Get all students
GET /api/students
Authorization: Bearer <token>

# Create new student
POST /api/students
Authorization: Bearer <token>
Content-Type: application/json

{
  "fullName": "أحمد محمد",
  "parentName": "محمد علي",
  "phoneNumber": "+966501234567",
  "age": 15,
  "level": "متوسط"
}
```

### AI Integration

```http
# Chat with AI Assistant
POST /api/ai/chat
Authorization: Bearer <token>
Content-Type: application/json

{
  "message": "ما هي إحصائيات الطلاب هذا الشهر؟",
  "context": "dashboard"
}
```

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT - راجع ملف [LICENSE](LICENSE) للتفاصيل.

## 📞 الدعم والتواصل

- **البريد الإلكتروني**: support@ischoolgo.com
- **الموقع الإلكتروني**: https://ischoolgo.com
- **التوثيق**: https://docs.ischoolgo.com

---

**تم تطوير هذا النظام بـ ❤️ للمؤسسات التعليمية العربية**
