-- ISCHOOLGO Management System - Sample Data
-- بيانات تجريبية للنظام

\c ischoolgo_db;

-- إدراج المستخدمين الأساسيين
-- كلمة المرور لجميع المستخدمين: password123
INSERT INTO users (username, email, password_hash, full_name, role, phone) VALUES
('admin', 'admin@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'مدير النظام', 'Admin', '+966501234567'),
('director', 'director@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'مدير المؤسسة', 'Director', '+966501234568'),
('headtrainer', 'headtrainer@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'رئيس المدربين', 'HeadTrainer', '+966501234569'),
('teacher1', 'teacher1@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'أحمد محمد', 'Teacher', '+966501234570'),
('teacher2', 'teacher2@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'فاطمة علي', 'Teacher', '+966501234571'),
('agent1', 'agent1@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'سارة أحمد', 'Agent', '+966501234572'),
('marketer1', 'marketer1@ischoolgo.com', '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/VcSAg/9u2', 'محمد خالد', 'Marketer', '+966501234573');

-- إدراج المدرسين
INSERT INTO teachers (user_id, full_name, phone, subjects, qualifications, experience, salary) VALUES
(4, 'أحمد محمد', '+966501234570', ARRAY['الرياضيات', 'الفيزياء'], 'بكالوريوس رياضيات - جامعة الملك سعود', 5, 8000.00),
(5, 'فاطمة علي', '+966501234571', ARRAY['اللغة الإنجليزية', 'الأدب'], 'ماجستير لغة إنجليزية - جامعة الملك عبدالعزيز', 7, 9000.00);

-- إدراج المجموعات
INSERT INTO groups (name, subject, level, teacher_id, max_students, schedule, start_date, end_date, description) VALUES
('مجموعة الرياضيات المتقدمة', 'الرياضيات', 'متقدم', 1, 15, 
 '{"days": ["الأحد", "الثلاثاء", "الخميس"], "time": "16:00-18:00"}', 
 '2025-01-01', '2025-06-30', 'مجموعة للطلاب المتفوقين في الرياضيات'),
('مجموعة الإنجليزية للمبتدئين', 'اللغة الإنجليزية', 'مبتدئ', 2, 20, 
 '{"days": ["السبت", "الاثنين", "الأربعاء"], "time": "14:00-16:00"}', 
 '2025-01-01', '2025-06-30', 'مجموعة تأسيسية في اللغة الإنجليزية'),
('مجموعة الفيزياء التطبيقية', 'الفيزياء', 'متوسط', 1, 12, 
 '{"days": ["الأحد", "الثلاثاء"], "time": "18:00-20:00"}', 
 '2025-02-01', '2025-07-31', 'مجموعة للطلاب في المستوى المتوسط');

-- إدراج الطلاب
INSERT INTO students (full_name, email, phone, date_of_birth, address, parent_name, parent_phone, group_id, enrollment_date) VALUES
('علي أحمد السالم', 'ali.salem@email.com', '+966501111111', '2005-03-15', 'الرياض - حي النرجس', 'أحمد السالم', '+966501111110', 1, '2025-01-01'),
('نورا محمد العتيبي', 'nora.otaibi@email.com', '+966501111112', '2006-07-22', 'الرياض - حي الملقا', 'محمد العتيبي', '+966501111113', 2, '2025-01-02'),
('خالد عبدالله الشمري', 'khalid.shamri@email.com', '+966501111114', '2005-11-08', 'الرياض - حي الياسمين', 'عبدالله الشمري', '+966501111115', 1, '2025-01-03'),
('ريم سعد القحطاني', 'reem.qahtani@email.com', '+966501111116', '2006-02-14', 'الرياض - حي الربوة', 'سعد القحطاني', '+966501111117', 2, '2025-01-04'),
('فهد ناصر الدوسري', 'fahad.dosari@email.com', '+966501111118', '2005-09-30', 'الرياض - حي الغدير', 'ناصر الدوسري', '+966501111119', 3, '2025-02-01'),
('لينا عمر الزهراني', 'lina.zahrani@email.com', '+966501111120', '2006-05-18', 'الرياض - حي الوادي', 'عمر الزهراني', '+966501111121', 2, '2025-01-05'),
('يوسف حسن العنزي', 'yusuf.anzi@email.com', '+966501111122', '2005-12-03', 'الرياض - حي الصحافة', 'حسن العنزي', '+966501111123', 1, '2025-01-06'),
('مريم فيصل الغامدي', 'mariam.ghamdi@email.com', '+966501111124', '2006-08-25', 'الرياض - حي الملز', 'فيصل الغامدي', '+966501111125', 3, '2025-02-02');

-- إدراج سجلات الحضور
INSERT INTO attendance (student_id, group_id, date, status, recorded_by) VALUES
(1, 1, '2025-01-05', 'Present', 4),
(3, 1, '2025-01-05', 'Present', 4),
(7, 1, '2025-01-05', 'Late', 4),
(2, 2, '2025-01-04', 'Present', 5),
(4, 2, '2025-01-04', 'Present', 5),
(6, 2, '2025-01-04', 'Absent', 5),
(5, 3, '2025-02-04', 'Present', 4),
(8, 3, '2025-02-04', 'Present', 4);

-- إدراج المدفوعات
INSERT INTO payments (student_id, amount, payment_date, payment_method, receipt_number, description, status, due_date, processed_by) VALUES
(1, 1200.00, '2025-01-01', 'Cash', 'REC-2025-001', 'رسوم شهر يناير - مجموعة الرياضيات', 'Paid', '2025-01-01', 6),
(2, 1000.00, '2025-01-02', 'Transfer', 'REC-2025-002', 'رسوم شهر يناير - مجموعة الإنجليزية', 'Paid', '2025-01-02', 6),
(3, 1200.00, '2025-01-03', 'Card', 'REC-2025-003', 'رسوم شهر يناير - مجموعة الرياضيات', 'Paid', '2025-01-03', 6),
(4, 1000.00, '2025-01-04', 'Cash', 'REC-2025-004', 'رسوم شهر يناير - مجموعة الإنجليزية', 'Paid', '2025-01-04', 6),
(5, 1100.00, '2025-02-01', 'Transfer', 'REC-2025-005', 'رسوم شهر فبراير - مجموعة الفيزياء', 'Paid', '2025-02-01', 6),
(6, 1000.00, '2025-01-05', 'Cash', 'REC-2025-006', 'رسوم شهر يناير - مجموعة الإنجليزية', 'Paid', '2025-01-05', 6),
(7, 1200.00, '2025-02-01', 'Card', 'REC-2025-007', 'رسوم شهر فبراير - مجموعة الرياضيات', 'Pending', '2025-02-01', 6),
(8, 1100.00, '2025-02-02', 'Transfer', 'REC-2025-008', 'رسوم شهر فبراير - مجموعة الفيزياء', 'Paid', '2025-02-02', 6);

-- إدراج الزوار المحتملين
INSERT INTO visitors (full_name, phone, email, age, interest_subject, interest_level, source, status, visit_date, assigned_to) VALUES
('سلمان عبدالرحمن', '+966502222221', 'salman@email.com', 16, 'الرياضيات', 'متوسط', 'إعلان فيسبوك', 'New', '2025-01-10', 6),
('هند محمد', '+966502222222', 'hind@email.com', 17, 'اللغة الإنجليزية', 'مبتدئ', 'إحالة من صديق', 'Contacted', '2025-01-11', 6),
('عبدالعزيز سعد', '+966502222223', 'abdulaziz@email.com', 15, 'الفيزياء', 'متقدم', 'موقع إلكتروني', 'Interested', '2025-01-12', 6),
('أمل أحمد', '+966502222224', 'amal@email.com', 16, 'الكيمياء', 'متوسط', 'إعلان جوجل', 'New', '2025-01-13', 6);

-- إدراج الحملات التسويقية
INSERT INTO marketing_campaigns (name, type, description, target_audience, budget, start_date, end_date, status, created_by) VALUES
('حملة العودة للمدارس 2025', 'Social', 'حملة تسويقية لجذب الطلاب الجدد مع بداية العام الدراسي', 'طلاب المرحلة الثانوية', 5000.00, '2024-12-01', '2025-01-31', 'Active', 7),
('حملة الإنجليزية للجميع', 'Online', 'حملة لترويج دورات اللغة الإنجليزية', 'جميع الأعمار', 3000.00, '2025-01-01', '2025-02-28', 'Active', 7),
('معرض التعليم 2025', 'Event', 'المشاركة في معرض التعليم السنوي', 'أولياء الأمور والطلاب', 8000.00, '2025-03-01', '2025-03-05', 'Planning', 7);

-- إدراج المصروفات
INSERT INTO expenses (category, description, amount, expense_date, payment_method, receipt_number, status, created_by, approved_by) VALUES
('المرافق', 'فاتورة الكهرباء - يناير 2025', 2500.00, '2025-01-15', 'Transfer', 'EXP-2025-001', 'Approved', 1, 2),
('الرواتب', 'راتب المدرس أحمد محمد - يناير', 8000.00, '2025-01-31', 'Transfer', 'EXP-2025-002', 'Approved', 1, 2),
('الرواتب', 'راتب المدرسة فاطمة علي - يناير', 9000.00, '2025-01-31', 'Transfer', 'EXP-2025-003', 'Approved', 1, 2),
('القرطاسية', 'شراء أدوات مكتبية ولوازم تعليمية', 1200.00, '2025-01-20', 'Cash', 'EXP-2025-004', 'Approved', 1, 2),
('الصيانة', 'صيانة أجهزة الكمبيوتر', 800.00, '2025-01-25', 'Card', 'EXP-2025-005', 'Approved', 1, 2);

-- إدراج المخزون
INSERT INTO inventory (item_name, category, description, quantity, unit_price, supplier, location) VALUES
('كتاب الرياضيات المتقدمة', 'كتب', 'كتاب منهج الرياضيات للمستوى المتقدم', 50, 45.00, 'دار المعرفة للنشر', 'مستودع الكتب'),
('كتاب قواعد اللغة الإنجليزية', 'كتب', 'كتاب تعليم قواعد اللغة الإنجليزية', 75, 35.00, 'مكتبة العلوم', 'مستودع الكتب'),
('آلة حاسبة علمية', 'أدوات', 'آلة حاسبة علمية للطلاب', 30, 85.00, 'شركة التقنية المتقدمة', 'مستودع الأدوات'),
('قلم أزرق', 'قرطاسية', 'أقلام زرقاء للكتابة', 200, 2.50, 'مكتبة الأقلام', 'مستودع القرطاسية'),
('دفتر ملاحظات', 'قرطاسية', 'دفاتر للملاحظات والواجبات', 150, 8.00, 'مصنع الدفاتر', 'مستودع القرطاسية'),
('سبورة ذكية', 'تقنية', 'سبورة تفاعلية للفصول الدراسية', 5, 3500.00, 'شركة التعليم الذكي', 'الفصول الدراسية');

-- إدراج الإشعارات
INSERT INTO notifications (user_id, title, message, type) VALUES
(4, 'تذكير: حصة الرياضيات', 'لديك حصة رياضيات اليوم في الساعة 4:00 مساءً', 'Info'),
(5, 'طالب جديد', 'تم تسجيل طالب جديد في مجموعة اللغة الإنجليزية', 'Success'),
(6, 'دفعة متأخرة', 'يوجد دفعة متأخرة للطالب يوسف حسن العنزي', 'Warning'),
(2, 'تقرير شهري', 'تقرير الإيرادات والمصروفات لشهر يناير جاهز للمراجعة', 'Info');

-- إدراج سجل النشاطات
INSERT INTO activity_log (user_id, action, entity_type, entity_id, details) VALUES
(1, 'إنشاء مستخدم جديد', 'User', 7, '{"username": "marketer1", "role": "Marketer"}'),
(4, 'تسجيل حضور', 'Attendance', 1, '{"student_id": 1, "status": "Present", "date": "2025-01-05"}'),
(6, 'إضافة دفعة', 'Payment', 1, '{"student_id": 1, "amount": 1200.00, "method": "Cash"}'),
(2, 'إنشاء مجموعة جديدة', 'Group', 3, '{"name": "مجموعة الفيزياء التطبيقية", "teacher_id": 1}'),
(7, 'إنشاء حملة تسويقية', 'Campaign', 1, '{"name": "حملة العودة للمدارس 2025", "budget": 5000.00}');

-- تحديث تسلسل الجداول
SELECT setval('users_id_seq', (SELECT MAX(id) FROM users));
SELECT setval('students_id_seq', (SELECT MAX(id) FROM students));
SELECT setval('teachers_id_seq', (SELECT MAX(id) FROM teachers));
SELECT setval('groups_id_seq', (SELECT MAX(id) FROM groups));
SELECT setval('attendance_id_seq', (SELECT MAX(id) FROM attendance));
SELECT setval('payments_id_seq', (SELECT MAX(id) FROM payments));
SELECT setval('visitors_id_seq', (SELECT MAX(id) FROM visitors));
SELECT setval('marketing_campaigns_id_seq', (SELECT MAX(id) FROM marketing_campaigns));
SELECT setval('expenses_id_seq', (SELECT MAX(id) FROM expenses));
SELECT setval('inventory_id_seq', (SELECT MAX(id) FROM inventory));
SELECT setval('notifications_id_seq', (SELECT MAX(id) FROM notifications));
SELECT setval('activity_log_id_seq', (SELECT MAX(id) FROM activity_log));

