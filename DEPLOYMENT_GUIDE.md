# دليل نشر منصة الألعاب الثقافية على Render

## الخطوات السريعة

### 1. إعداد GitHub Repository

```bash
# في مجلد المشروع
git init
git add .
git commit -m "Initial commit: Cultural Games Platform"
git branch -M main
git remote add origin https://github.com/Mohamedabdelguom1/cultural-games-platform.git
git push -u origin main
```

### 2. إنشاء حساب على Render

1. اذهب إلى https://render.com
2. انقر على "Sign Up"
3. اختر "Sign up with GitHub"
4. وافق على الأذونات

### 3. إنشاء Web Service على Render

1. في لوحة التحكم، انقر على "New +"
2. اختر "Web Service"
3. اختر repository: `cultural-games-platform`
4. املأ البيانات:
   - **Name:** `cultural-games-platform`
   - **Environment:** `Node`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Plan:** `Free`

### 4. إضافة قاعدة البيانات

1. في Render، انقر على "New +"
2. اختر "PostgreSQL"
3. اسم قاعدة البيانات: `cultural-games-db`
4. اختر `Free` plan

### 5. ربط قاعدة البيانات مع التطبيق

1. انسخ `DATABASE_URL` من قاعدة البيانات
2. في Web Service، اذهب إلى "Environment"
3. أضف المتغيرات التالية:

```
DATABASE_URL=postgresql://...  (من قاعدة البيانات)
NODE_ENV=production
JWT_SECRET=your_secret_key
VITE_APP_ID=your_app_id
OAUTH_SERVER_URL=https://api.manus.im
VITE_OAUTH_PORTAL_URL=https://manus.im/login
OWNER_OPEN_ID=your_owner_id
OWNER_NAME=Your Name
BUILT_IN_FORGE_API_URL=https://api.manus.im
BUILT_IN_FORGE_API_KEY=your_key
VITE_FRONTEND_FORGE_API_KEY=your_key
VITE_FRONTEND_FORGE_API_URL=https://api.manus.im
VITE_ANALYTICS_ENDPOINT=https://analytics.manus.im
VITE_ANALYTICS_WEBSITE_ID=your_id
VITE_APP_TITLE=منصة الألعاب الثقافية
```

### 6. تشغيل النشر

1. انقر على "Deploy"
2. انتظر حتى ينتهي النشر (5-10 دقائق)
3. ستحصل على رابط مثل: `https://cultural-games-platform.onrender.com`

### 7. ربط دومينك (اختياري)

1. في Render، اذهب إلى "Custom Domain"
2. أدخل دومينك: `maxautomation.cfd`
3. اتبع التعليمات لتحديث DNS

## ملاحظات مهمة

- ✅ الخطة المجانية تتضمن 750 ساعة شهرية
- ✅ قاعدة البيانات المجانية محدودة بـ 256MB
- ✅ التطبيق سيتوقف بعد 15 دقيقة من عدم الاستخدام (على الخطة المجانية)
- ✅ لتجنب التوقف، يمكنك استخدام خدمة مثل Uptime Robot

## استكشاف الأخطاء

إذا واجهت مشاكل:

1. تحقق من Logs في Render
2. تأكد من أن جميع المتغيرات البيئية صحيحة
3. تأكد من أن قاعدة البيانات متصلة
4. جرب إعادة النشر

## الدعم

للمزيد من المساعدة:
- Render Docs: https://render.com/docs
- GitHub Issues: https://github.com/Mohamedabdelguom1/cultural-games-platform/issues
