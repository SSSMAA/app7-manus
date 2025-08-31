#!/bin/bash

# ألوان للنص
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# دالة طباعة الرسائل الملونة
print_message() {
    echo -e "${2}[$(date '+%Y-%m-%d %H:%M:%S')] $1${NC}"
}

print_success() {
    print_message "$1" "$GREEN"
}

print_error() {
    print_message "$1" "$RED"
}

print_warning() {
    print_message "$1" "$YELLOW"
}

print_info() {
    print_message "$1" "$BLUE"
}

# فحص وجود Docker و Docker Compose
check_requirements() {
    print_info "فحص المتطلبات..."
    
    if ! command -v docker &> /dev/null; then
        print_error "Docker غير مثبت. يرجى تثبيت Docker أولاً."
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null; then
        print_error "Docker Compose غير مثبت. يرجى تثبيت Docker Compose أولاً."
        exit 1
    fi
    
    print_success "جميع المتطلبات متوفرة."
}

# فحص وجود ملف .env
check_env_file() {
    print_info "فحص ملف متغيرات البيئة..."
    
    if [ ! -f .env ]; then
        print_warning "ملف .env غير موجود. سيتم إنشاؤه من .env.example"
        
        if [ -f .env.example ]; then
            cp .env.example .env
            print_warning "يرجى تحديث ملف .env بالقيم الصحيحة قبل المتابعة."
            print_warning "خاصة: DB_PASSWORD, JWT_SECRET, GEMINI_API_KEY"
            read -p "اضغط Enter للمتابعة بعد تحديث ملف .env..."
        else
            print_error "ملف .env.example غير موجود."
            exit 1
        fi
    fi
    
    print_success "ملف .env موجود."
}

# بناء الصور
build_images() {
    print_info "بناء صور Docker..."
    
    docker-compose build --no-cache
    
    if [ $? -eq 0 ]; then
        print_success "تم بناء الصور بنجاح."
    else
        print_error "فشل في بناء الصور."
        exit 1
    fi
}

# تشغيل النظام
start_system() {
    print_info "تشغيل النظام..."
    
    # إيقاف أي حاويات قديمة
    docker-compose down
    
    # تشغيل النظام
    docker-compose up -d
    
    if [ $? -eq 0 ]; then
        print_success "تم تشغيل النظام بنجاح."
    else
        print_error "فشل في تشغيل النظام."
        exit 1
    fi
}

# فحص حالة الخدمات
check_services() {
    print_info "فحص حالة الخدمات..."
    
    sleep 10 # انتظار تشغيل الخدمات
    
    # فحص قاعدة البيانات
    if docker-compose exec -T database pg_isready -U ischoolgo_user -d ischoolgo_db > /dev/null 2>&1; then
        print_success "قاعدة البيانات تعمل بشكل صحيح."
    else
        print_error "قاعدة البيانات لا تعمل."
    fi
    
    # فحص Backend
    if curl -f http://localhost:3001/health > /dev/null 2>&1; then
        print_success "Backend يعمل بشكل صحيح."
    else
        print_error "Backend لا يعمل."
    fi
    
    # فحص Frontend
    if curl -f http://localhost > /dev/null 2>&1; then
        print_success "Frontend يعمل بشكل صحيح."
    else
        print_error "Frontend لا يعمل."
    fi
}

# عرض معلومات النظام
show_system_info() {
    print_info "معلومات النظام:"
    echo "=================================="
    echo "🌐 Frontend: http://localhost"
    echo "🔧 Backend API: http://localhost:3001"
    echo "📊 Health Check: http://localhost:3001/health"
    echo "🗄️  Database: localhost:5432"
    echo "=================================="
    echo ""
    print_info "للوصول إلى logs الخدمات:"
    echo "docker-compose logs -f [service_name]"
    echo ""
    print_info "لإيقاف النظام:"
    echo "docker-compose down"
    echo ""
    print_info "لإعادة تشغيل خدمة معينة:"
    echo "docker-compose restart [service_name]"
}

# الدالة الرئيسية
main() {
    print_info "🚀 بدء نشر نظام ISCHOOLGO Management System"
    echo "=============================================="
    
    check_requirements
    check_env_file
    build_images
    start_system
    check_services
    show_system_info
    
    print_success "✅ تم نشر النظام بنجاح!"
}

# تشغيل الدالة الرئيسية
main "$@"

