#!/bin/bash

# إعدادات النسخ الاحتياطي
DB_HOST="database"
DB_NAME="ischoolgo_db"
DB_USER="ischoolgo_user"
BACKUP_DIR="/backups"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/ischoolgo_backup_$DATE.sql"
LOG_FILE="$BACKUP_DIR/backup.log"

# إنشاء مجلد النسخ الاحتياطي إذا لم يكن موجوداً
mkdir -p $BACKUP_DIR

# تسجيل بداية النسخ الاحتياطي
echo "$(date): بدء النسخ الاحتياطي..." >> $LOG_FILE

# إنشاء النسخة الاحتياطية
pg_dump -h $DB_HOST -U $DB_USER -d $DB_NAME > $BACKUP_FILE

# فحص نجاح العملية
if [ $? -eq 0 ]; then
    echo "$(date): تم إنشاء النسخة الاحتياطية بنجاح: $BACKUP_FILE" >> $LOG_FILE
    
    # ضغط الملف
    gzip $BACKUP_FILE
    echo "$(date): تم ضغط النسخة الاحتياطية: $BACKUP_FILE.gz" >> $LOG_FILE
    
    # حذف النسخ الاحتياطية الأقدم من 30 يوم
    find $BACKUP_DIR -name "ischoolgo_backup_*.sql.gz" -mtime +30 -delete
    echo "$(date): تم حذف النسخ الاحتياطية القديمة" >> $LOG_FILE
    
else
    echo "$(date): فشل في إنشاء النسخة الاحتياطية" >> $LOG_FILE
    exit 1
fi

echo "$(date): انتهاء النسخ الاحتياطي" >> $LOG_FILE

