# 📚 ISCHOOLGO API Documentation

توثيق شامل لجميع API endpoints في نظام ISCHOOLGO Management System.

## 📋 جدول المحتويات

1. [نظرة عامة](#نظرة-عامة)
2. [المصادقة](#المصادقة)
3. [إدارة المستخدمين](#إدارة-المستخدمين)
4. [إدارة الطلاب](#إدارة-الطلاب)
5. [إدارة المدرسين](#إدارة-المدرسين)
6. [إدارة المجموعات](#إدارة-المجموعات)
7. [إدارة المدفوعات](#إدارة-المدفوعات)
8. [إدارة الحضور](#إدارة-الحضور)
9. [الذكاء الاصطناعي](#الذكاء-الاصطناعي)
10. [إدارة الملفات](#إدارة-الملفات)
11. [رموز الأخطاء](#رموز-الأخطاء)

## 🌐 نظرة عامة

### Base URL
```
Development: http://localhost:3001/api
Production: https://yourdomain.com/api
```

### Content Type
جميع الطلبات والاستجابات تستخدم `application/json` إلا إذا ذُكر خلاف ذلك.

### Response Format
```json
{
  "success": true,
  "data": {},
  "message": "رسالة نجاح",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

### Error Format
```json
{
  "success": false,
  "error": "رسالة الخطأ",
  "code": "ERROR_CODE",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

## 🔐 المصادقة

### تسجيل الدخول

**POST** `/auth/login`

```json
{
  "username": "admin",
  "password": "admin123"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "user": {
      "id": 1,
      "username": "admin",
      "role": "admin",
      "fullName": "مدير النظام",
      "permissions": ["all"]
    }
  },
  "message": "تم تسجيل الدخول بنجاح"
}
```

### تسجيل الخروج

**POST** `/auth/logout`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "تم تسجيل الخروج بنجاح"
}
```

### تجديد الرمز المميز

**POST** `/auth/refresh`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "token": "new_jwt_token_here"
  }
}
```

### التحقق من الرمز المميز

**GET** `/auth/verify`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "admin",
      "role": "admin",
      "permissions": ["all"]
    }
  }
}
```

## 👥 إدارة المستخدمين

### الحصول على جميع المستخدمين

**GET** `/users`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (optional): رقم الصفحة (افتراضي: 1)
- `limit` (optional): عدد العناصر في الصفحة (افتراضي: 10)
- `role` (optional): تصفية حسب الدور
- `search` (optional): البحث في الاسم أو اسم المستخدم

**Response:**
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 1,
        "username": "admin",
        "fullName": "مدير النظام",
        "role": "admin",
        "email": "admin@example.com",
        "isActive": true,
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "pages": 1
    }
  }
}
```

### إنشاء مستخدم جديد

**POST** `/users`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "username": "new_user",
  "password": "secure_password",
  "fullName": "اسم المستخدم الكامل",
  "role": "agent",
  "email": "user@example.com",
  "phoneNumber": "+966501234567"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 2,
      "username": "new_user",
      "fullName": "اسم المستخدم الكامل",
      "role": "agent",
      "email": "user@example.com",
      "phoneNumber": "+966501234567",
      "isActive": true,
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  },
  "message": "تم إنشاء المستخدم بنجاح"
}
```

### تحديث مستخدم

**PUT** `/users/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "fullName": "الاسم المحدث",
  "email": "updated@example.com",
  "phoneNumber": "+966501234567",
  "isActive": true
}
```

### حذف مستخدم

**DELETE** `/users/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "تم حذف المستخدم بنجاح"
}
```

## 🎓 إدارة الطلاب

### الحصول على جميع الطلاب

**GET** `/students`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `page` (optional): رقم الصفحة
- `limit` (optional): عدد العناصر في الصفحة
- `search` (optional): البحث في الاسم أو رقم الهاتف
- `level` (optional): تصفية حسب المستوى
- `status` (optional): تصفية حسب الحالة

**Response:**
```json
{
  "success": true,
  "data": {
    "students": [
      {
        "id": 1,
        "fullName": "أحمد محمد علي",
        "parentName": "محمد علي",
        "phoneNumber": "+966501234567",
        "age": 15,
        "level": "متوسط",
        "status": "active",
        "enrollmentDate": "2024-01-01",
        "notes": "طالب متميز",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 1,
      "pages": 1
    }
  }
}
```

### إنشاء طالب جديد

**POST** `/students`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "fullName": "أحمد محمد علي",
  "parentName": "محمد علي",
  "phoneNumber": "+966501234567",
  "age": 15,
  "level": "متوسط",
  "enrollmentDate": "2024-01-01",
  "notes": "طالب جديد"
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "student": {
      "id": 1,
      "fullName": "أحمد محمد علي",
      "parentName": "محمد علي",
      "phoneNumber": "+966501234567",
      "age": 15,
      "level": "متوسط",
      "status": "active",
      "enrollmentDate": "2024-01-01",
      "notes": "طالب جديد",
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  },
  "message": "تم إضافة الطالب بنجاح"
}
```

### الحصول على طالب محدد

**GET** `/students/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "student": {
      "id": 1,
      "fullName": "أحمد محمد علي",
      "parentName": "محمد علي",
      "phoneNumber": "+966501234567",
      "age": 15,
      "level": "متوسط",
      "status": "active",
      "enrollmentDate": "2024-01-01",
      "notes": "طالب متميز",
      "payments": [
        {
          "id": 1,
          "amount": 500,
          "paymentDate": "2024-01-01",
          "method": "cash"
        }
      ],
      "attendance": [
        {
          "date": "2024-01-01",
          "status": "present"
        }
      ],
      "createdAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### تحديث طالب

**PUT** `/students/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "fullName": "أحمد محمد علي المحدث",
  "parentName": "محمد علي",
  "phoneNumber": "+966501234567",
  "age": 16,
  "level": "متقدم",
  "notes": "تم ترقيته للمستوى المتقدم"
}
```

### حذف طالب

**DELETE** `/students/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "تم حذف الطالب بنجاح"
}
```

## 👨‍🏫 إدارة المدرسين

### الحصول على جميع المدرسين

**GET** `/teachers`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "teachers": [
      {
        "id": 1,
        "fullName": "أستاذ محمد أحمد",
        "phoneNumber": "+966501234567",
        "email": "teacher@example.com",
        "specialization": "الرياضيات",
        "hireDate": "2024-01-01",
        "status": "active",
        "salary": 5000,
        "groups": [
          {
            "id": 1,
            "name": "مجموعة الرياضيات المتقدمة"
          }
        ]
      }
    ]
  }
}
```

### إنشاء مدرس جديد

**POST** `/teachers`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "fullName": "أستاذ محمد أحمد",
  "phoneNumber": "+966501234567",
  "email": "teacher@example.com",
  "specialization": "الرياضيات",
  "hireDate": "2024-01-01",
  "salary": 5000
}
```

## 👥 إدارة المجموعات

### الحصول على جميع المجموعات

**GET** `/groups`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "groups": [
      {
        "id": 1,
        "name": "مجموعة الرياضيات المتقدمة",
        "subject": "الرياضيات",
        "level": "متقدم",
        "teacherId": 1,
        "teacherName": "أستاذ محمد أحمد",
        "schedule": "الأحد والثلاثاء 4:00 مساءً",
        "capacity": 20,
        "currentStudents": 15,
        "monthlyFee": 300,
        "status": "active",
        "students": [
          {
            "id": 1,
            "fullName": "أحمد محمد علي"
          }
        ]
      }
    ]
  }
}
```

### إنشاء مجموعة جديدة

**POST** `/groups`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "name": "مجموعة الرياضيات المتقدمة",
  "subject": "الرياضيات",
  "level": "متقدم",
  "teacherId": 1,
  "schedule": "الأحد والثلاثاء 4:00 مساءً",
  "capacity": 20,
  "monthlyFee": 300
}
```

### إضافة طالب إلى مجموعة

**POST** `/groups/:groupId/students`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "studentId": 1
}
```

### إزالة طالب من مجموعة

**DELETE** `/groups/:groupId/students/:studentId`

**Headers:**
```
Authorization: Bearer <token>
```

## 💰 إدارة المدفوعات

### الحصول على جميع المدفوعات

**GET** `/payments`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `studentId` (optional): تصفية حسب الطالب
- `startDate` (optional): تاريخ البداية (YYYY-MM-DD)
- `endDate` (optional): تاريخ النهاية (YYYY-MM-DD)
- `method` (optional): طريقة الدفع
- `status` (optional): حالة الدفع

**Response:**
```json
{
  "success": true,
  "data": {
    "payments": [
      {
        "id": 1,
        "studentId": 1,
        "studentName": "أحمد محمد علي",
        "amount": 500,
        "paymentDate": "2024-01-01",
        "method": "cash",
        "status": "completed",
        "description": "رسوم شهر يناير",
        "receiptNumber": "RCP-2024-001",
        "createdBy": "admin",
        "createdAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "summary": {
      "totalAmount": 500,
      "totalPayments": 1,
      "byMethod": {
        "cash": 500,
        "card": 0,
        "transfer": 0
      }
    }
  }
}
```

### إنشاء دفعة جديدة

**POST** `/payments`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "studentId": 1,
  "amount": 500,
  "paymentDate": "2024-01-01",
  "method": "cash",
  "description": "رسوم شهر يناير",
  "receiptNumber": "RCP-2024-001"
}
```

### تحديث دفعة

**PUT** `/payments/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "amount": 600,
  "method": "card",
  "description": "رسوم شهر يناير - محدثة"
}
```

### حذف دفعة

**DELETE** `/payments/:id`

**Headers:**
```
Authorization: Bearer <token>
```

## 📅 إدارة الحضور

### الحصول على سجلات الحضور

**GET** `/attendance`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `groupId` (optional): تصفية حسب المجموعة
- `studentId` (optional): تصفية حسب الطالب
- `date` (optional): تاريخ محدد (YYYY-MM-DD)
- `startDate` (optional): تاريخ البداية
- `endDate` (optional): تاريخ النهاية

**Response:**
```json
{
  "success": true,
  "data": {
    "attendance": [
      {
        "id": 1,
        "studentId": 1,
        "studentName": "أحمد محمد علي",
        "groupId": 1,
        "groupName": "مجموعة الرياضيات المتقدمة",
        "date": "2024-01-01",
        "status": "present",
        "notes": "حضر في الوقت المحدد",
        "markedBy": "teacher",
        "markedAt": "2024-01-01T16:00:00.000Z"
      }
    ],
    "summary": {
      "totalSessions": 1,
      "present": 1,
      "absent": 0,
      "late": 0,
      "attendanceRate": 100
    }
  }
}
```

### تسجيل الحضور

**POST** `/attendance`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "groupId": 1,
  "date": "2024-01-01",
  "attendance": [
    {
      "studentId": 1,
      "status": "present",
      "notes": "حضر في الوقت المحدد"
    },
    {
      "studentId": 2,
      "status": "absent",
      "notes": "غياب بعذر"
    }
  ]
}
```

### تحديث سجل حضور

**PUT** `/attendance/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "status": "late",
  "notes": "تأخر 15 دقيقة"
}
```

## 🤖 الذكاء الاصطناعي

### محادثة مع المساعد الذكي

**POST** `/ai/chat`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "message": "ما هي إحصائيات الطلاب هذا الشهر؟",
  "context": "dashboard",
  "conversationId": "conv-123" // اختياري
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "response": "بناءً على البيانات المتاحة، إليك إحصائيات الطلاب لهذا الشهر:\n\n- إجمالي الطلاب: 150 طالب\n- طلاب جدد: 25 طالب\n- معدل الحضور: 85%\n- إجمالي المدفوعات: 45,000 ريال",
    "conversationId": "conv-123",
    "suggestions": [
      "عرض تفاصيل الطلاب الجدد",
      "تحليل معدلات الحضور",
      "إحصائيات المدفوعات"
    ]
  }
}
```

### تحليل البيانات

**POST** `/ai/analyze`

**Headers:**
```
Authorization: Bearer <token>
```

**Body:**
```json
{
  "type": "student_performance",
  "period": "monthly",
  "filters": {
    "groupId": 1,
    "startDate": "2024-01-01",
    "endDate": "2024-01-31"
  }
}
```

**Response:**
```json
{
  "success": true,
  "data": {
    "analysis": {
      "summary": "تحليل أداء الطلاب لشهر يناير 2024",
      "insights": [
        "معدل الحضور ممتاز (85%)",
        "نسبة الدفع في الوقت المحدد: 90%",
        "الطلاب الأكثر تفاعلاً: أحمد، فاطمة، محمد"
      ],
      "recommendations": [
        "متابعة الطلاب ذوي الحضور المنخفض",
        "تحفيز الطلاب المتميزين",
        "مراجعة أسعار الرسوم"
      ],
      "charts": {
        "attendanceChart": "data:image/png;base64,..."
      }
    }
  }
}
```

### الحصول على اقتراحات ذكية

**GET** `/ai/suggestions`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `context`: السياق (dashboard, students, payments, etc.)

**Response:**
```json
{
  "success": true,
  "data": {
    "suggestions": [
      {
        "type": "payment_reminder",
        "title": "تذكير بالمدفوعات المتأخرة",
        "description": "يوجد 5 طلاب لديهم مدفوعات متأخرة",
        "action": "view_overdue_payments",
        "priority": "high"
      },
      {
        "type": "attendance_alert",
        "title": "تنبيه الحضور",
        "description": "انخفاض معدل الحضور في مجموعة الفيزياء",
        "action": "view_attendance_report",
        "priority": "medium"
      }
    ]
  }
}
```

## 📁 إدارة الملفات

### رفع ملف

**POST** `/upload`

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Body:**
```
file: [file data]
type: "student_document" // student_document, payment_receipt, profile_photo
entityId: 1 // ID الطالب أو الكيان المرتبط
description: "وثيقة الهوية" // اختياري
```

**Response:**
```json
{
  "success": true,
  "data": {
    "file": {
      "id": 1,
      "filename": "document_123.pdf",
      "originalName": "هوية_الطالب.pdf",
      "path": "/uploads/students/documents/document_123.pdf",
      "size": 1024000,
      "mimeType": "application/pdf",
      "type": "student_document",
      "entityId": 1,
      "description": "وثيقة الهوية",
      "uploadedBy": "admin",
      "uploadedAt": "2024-01-01T00:00:00.000Z"
    }
  },
  "message": "تم رفع الملف بنجاح"
}
```

### رفع ملفات متعددة

**POST** `/upload/multiple`

**Headers:**
```
Authorization: Bearer <token>
Content-Type: multipart/form-data
```

**Body:**
```
files: [multiple file data]
type: "student_documents"
entityId: 1
```

### الحصول على ملف

**GET** `/files/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "file": {
      "id": 1,
      "filename": "document_123.pdf",
      "originalName": "هوية_الطالب.pdf",
      "path": "/uploads/students/documents/document_123.pdf",
      "size": 1024000,
      "mimeType": "application/pdf",
      "type": "student_document",
      "entityId": 1,
      "description": "وثيقة الهوية",
      "uploadedBy": "admin",
      "uploadedAt": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### تحميل ملف

**GET** `/files/:id/download`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** Binary file data

### حذف ملف

**DELETE** `/files/:id`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "message": "تم حذف الملف بنجاح"
}
```

### الحصول على ملفات كيان معين

**GET** `/files/entity/:entityType/:entityId`

**Headers:**
```
Authorization: Bearer <token>
```

**Parameters:**
- `entityType`: نوع الكيان (student, teacher, payment)
- `entityId`: معرف الكيان

**Response:**
```json
{
  "success": true,
  "data": {
    "files": [
      {
        "id": 1,
        "filename": "document_123.pdf",
        "originalName": "هوية_الطالب.pdf",
        "type": "student_document",
        "size": 1024000,
        "uploadedAt": "2024-01-01T00:00:00.000Z"
      }
    ]
  }
}
```

## 📊 التقارير والإحصائيات

### تقرير شامل

**GET** `/reports/dashboard`

**Headers:**
```
Authorization: Bearer <token>
```

**Response:**
```json
{
  "success": true,
  "data": {
    "summary": {
      "totalStudents": 150,
      "totalTeachers": 12,
      "totalGroups": 8,
      "totalRevenue": 45000,
      "monthlyGrowth": 15.5
    },
    "charts": {
      "studentsGrowth": [
        { "month": "يناير", "count": 120 },
        { "month": "فبراير", "count": 135 },
        { "month": "مارس", "count": 150 }
      ],
      "revenueByMonth": [
        { "month": "يناير", "amount": 36000 },
        { "month": "فبراير", "amount": 40500 },
        { "month": "مارس", "amount": 45000 }
      ],
      "attendanceRate": [
        { "group": "الرياضيات", "rate": 85 },
        { "group": "الفيزياء", "rate": 78 },
        { "group": "الكيمياء", "rate": 92 }
      ]
    }
  }
}
```

### تقرير المدفوعات

**GET** `/reports/payments`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `startDate`: تاريخ البداية
- `endDate`: تاريخ النهاية
- `groupBy`: تجميع حسب (day, week, month)

### تقرير الحضور

**GET** `/reports/attendance`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `groupId` (optional): معرف المجموعة
- `startDate`: تاريخ البداية
- `endDate`: تاريخ النهاية

## 🔍 البحث المتقدم

### البحث العام

**GET** `/search`

**Headers:**
```
Authorization: Bearer <token>
```

**Query Parameters:**
- `q`: نص البحث
- `type` (optional): نوع البحث (students, teachers, payments)
- `limit` (optional): عدد النتائج

**Response:**
```json
{
  "success": true,
  "data": {
    "results": {
      "students": [
        {
          "id": 1,
          "fullName": "أحمد محمد علي",
          "phoneNumber": "+966501234567",
          "type": "student"
        }
      ],
      "teachers": [],
      "payments": []
    },
    "total": 1
  }
}
```

## ⚡ فحص صحة النظام

### فحص الصحة العام

**GET** `/health`

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-01T00:00:00.000Z",
    "uptime": 86400,
    "version": "1.0.0",
    "services": {
      "database": "connected",
      "redis": "connected",
      "ai": "available"
    },
    "memory": {
      "used": "256MB",
      "free": "768MB",
      "total": "1GB"
    }
  }
}
```

### فحص صحة قاعدة البيانات

**GET** `/health/database`

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "connected",
    "responseTime": "5ms",
    "activeConnections": 3,
    "maxConnections": 100
  }
}
```

## ❌ رموز الأخطاء

### HTTP Status Codes

- `200` - نجح الطلب
- `201` - تم إنشاء المورد بنجاح
- `400` - خطأ في البيانات المرسلة
- `401` - غير مصرح للوصول
- `403` - ممنوع الوصول
- `404` - المورد غير موجود
- `422` - بيانات غير صالحة
- `429` - تم تجاوز حد الطلبات
- `500` - خطأ في الخادم

### Application Error Codes

```json
{
  "AUTH_INVALID_CREDENTIALS": "بيانات الدخول غير صحيحة",
  "AUTH_TOKEN_EXPIRED": "انتهت صلاحية الرمز المميز",
  "AUTH_INSUFFICIENT_PERMISSIONS": "صلاحيات غير كافية",
  "VALIDATION_ERROR": "خطأ في التحقق من البيانات",
  "STUDENT_NOT_FOUND": "الطالب غير موجود",
  "TEACHER_NOT_FOUND": "المدرس غير موجود",
  "GROUP_NOT_FOUND": "المجموعة غير موجودة",
  "PAYMENT_NOT_FOUND": "الدفعة غير موجودة",
  "FILE_TOO_LARGE": "حجم الملف كبير جداً",
  "FILE_TYPE_NOT_ALLOWED": "نوع الملف غير مسموح",
  "DATABASE_ERROR": "خطأ في قاعدة البيانات",
  "AI_SERVICE_UNAVAILABLE": "خدمة الذكاء الاصطناعي غير متاحة",
  "RATE_LIMIT_EXCEEDED": "تم تجاوز حد الطلبات"
}
```

## 🔒 الأمان والأذونات

### مستويات الأذونات

1. **Admin**: جميع الصلاحيات
2. **Director**: إدارة عامة (عدا إعدادات النظام)
3. **Head Trainer**: إدارة المدرسين والمجموعات
4. **Marketer**: إدارة التسويق والزوار
5. **Agent**: إدارة الطلاب والمدفوعات
6. **Teacher**: عرض المجموعات المخصصة وتسجيل الحضور

### Rate Limiting

- **عام**: 100 طلب كل 15 دقيقة
- **تسجيل الدخول**: 5 محاولات كل 15 دقيقة
- **الذكاء الاصطناعي**: 10 طلبات كل دقيقة
- **رفع الملفات**: 20 ملف كل دقيقة

### أمان الملفات

- الحد الأقصى لحجم الملف: 10MB
- الأنواع المسموحة: jpg, jpeg, png, gif, pdf, doc, docx, xls, xlsx
- فحص تلقائي للفيروسات
- تشفير أسماء الملفات

---

**هذا التوثيق يغطي جميع API endpoints المتاحة في النظام. للمساعدة الإضافية أو الإبلاغ عن مشاكل، يرجى التواصل مع فريق التطوير.**

