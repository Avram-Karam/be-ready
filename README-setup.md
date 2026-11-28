# إعداد قاعدة البيانات والحماية (Firebase)

1. ادخل https://console.firebase.google.com وأنشئ مشروع جديد.
2. **Build > Firestore Database > Create database** (اختار Production mode ومنطقة قريبة).
3. **Build > Authentication > Get started > Email/Password > Enable**.
4. **Project settings > Your apps > Web (</>)** وانسخ الـ config وحطه في `firebase-config.js`.
5. **Authentication > Users > Add user**: أنشئ حساب الأدمن (إيميل + باسورد قوي)، وانسخ الـ **User UID**.
6. **Firestore > Start collection** باسم `admins`، Document ID = الـ UID، وأي حقل (مثلًا `role: "admin"`).
7. انسخ محتوى `firestore.rules` في **Firestore > Rules** واضغط Publish.
8. افتح `admin.html`، سجّل دخول، ادخل «الأسئلة المنشورة» واضغط **استيراد الأسئلة الـ ١٢ الحالية**.
9. النشر: `npm i -g firebase-tools` ثم `firebase login` ثم `firebase init` (اختار Hosting وFirestore، وما تكتبش فوق الملفات الحالية) ثم `firebase deploy`.
10. **Authentication > Settings > Authorized domains**: تأكد إن دومين موقعك مضاف.

## الحماية الموجودة
- الزوار يقدروا **يضيفوا** سؤال بس (3–300 حرف)، وما يقدروش يقروا أو يعدلوا أو يمسحوا أي حاجة.
- الإدارة بس (UID مسجل في `admins`) تقرأ الوارد وتعدل المنشور.
- فخ روبوتات مخفي + حد دقيقة بين كل سؤال والتاني.
- كل نص بيتعرض بيتعقّم (ضد حقن HTML)، وفي ملف `firebase.json` رؤوس أمان (CSP, HSTS, ...).

## توصيات إضافية
- فعّل **App Check** (reCAPTCHA v3) من Firebase لمنع السبام الآلي.
- فعّل **Budget alerts** في Google Cloud.
- استخدم باسورد قوي + تحقق بخطوتين لحساب جوجل المالك للمشروع.
