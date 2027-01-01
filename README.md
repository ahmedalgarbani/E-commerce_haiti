<div dir="rtl">

# متجر قمرية

متجر إلكتروني لمطعم يمني: حلويات، وأكل شعبي، وأطباق تُطبخ عند الطلب.

يختار العميل أصنافه ويسجّل طلبه دون إنشاء حساب. يُحفظ الطلب في قاعدة البيانات أولًا، ثم يُفتح الواتساب على رقم المطعم برسالة فيها الطلب كاملًا، والدفع يُتفق عليه هناك.

![الصفحة الرئيسية نهارًا](docs/home-day.webp)

![الصفحة الرئيسية ليلًا](docs/home-night.webp)

![على الجوال: القائمة، والسفرة، وطلب طبق غير موجود، ومتابعة الطلب](docs/phones.webp)

## ما الذي فيه

**للعميل**

- قائمة بأقسام وبحث وخيارات لكل صنف (الحجم، الإضافات، الحرارة)
- سفرة ترتّب الأطباق أمامه كما ستصل، مع حساب التوصيل والعروض والكوبونات
- «على كيفك»: يصف طبقًا غير موجود بمكوناته وتفاصيله وصورته، ويُطبخ له
- متابعة الطلب خطوة بخطوة من رابط في رسالة الواتساب
- فعاليات يحجز مقعده فيها، وتقييمات لمن عنده حساب
- وضع داكن، ويعمل على كل الشاشات

**للمطعم**

- لوحة مؤشرات: المبيعات، وعدد الطلبات، وأوقات الذروة، والأكثر طلبًا، وما ضاع من الطلبات
- لوح للطلبات حسب حالتها، مع تعديل الكميات والأسعار المتفق عليها وتسجيل الدفع يدويًا
- جداول حركة: كل تغيير على طلب أو كمية صنف، ومن فعله، ومتى
- أصناف وأقسام وعروض وفعاليات وتقييمات وعملاء
- مستخدمون بأدوار وصلاحيات تحددها أنت
- إعدادات تغيّر الموقع كله: الاسم، والشعار، والألوان، وأوقات العمل، والتوصيل، ونص رسالة الواتساب، ومحركات البحث

![لوحة المؤشرات](docs/dashboard.webp)

![لوح الطلبات](docs/orders.webp)

![تغيير ألوان الموقع من لوحة الإدارة](docs/appearance.webp)

## التشغيل

تحتاج [دوكر](https://docs.docker.com/get-started/get-docker/) فقط:

```bash
git clone https://github.com/ahmedalgarbani/E-commerce_haiti.git
cd E-commerce_haiti
docker compose up -d
```

التشغيل الأول يأخذ بضع دقائق لأنه يبني المشروع. بعده افتح:

- الموقع: <http://localhost:3000>
- لوحة الإدارة: <http://localhost:3000/admin>

بريد الدخول `admin@example.com`، وكلمة المرور عشوائية تظهر مرة واحدة في السجل:

```bash
docker compose logs api
```

غيّرها بعد الدخول من اسمك أسفل القائمة الجانبية.

لتغيير أي إعداد قبل التشغيل، مثل بريد المدير أو المنفذ، انسخ `.env.example` باسم `.env` وعدّل فيه. كل سطر فيه مشروح.

## قبل الافتتاح

1. **رقم الواتساب:** الإعدادات، ثم «الواتساب والتواصل». بدونه يُحفظ الطلب ولا يجد العميل من يرسل له.
2. **الاسم والشعار:** «قمرية» اسم مؤقت، تغيّره من «بيانات المطعم».
3. **أوقات العمل ومناطق التوصيل وأسعارها.**
4. **القائمة:** الأصناف والأسعار والصور الموجودة أمثلة. عدّلها أو احذفها.

## كيف يمشي الطلب

بانتظار التأكيد ← مؤكد ← قيد التحضير ← جاهز ← في الطريق ← اكتمل

- يبدأ الطلب «بانتظار التأكيد» لأن العميل قد لا يرسل رسالة الواتساب. اللوحة تبيّن من لم يفتح الواتساب حتى تكلّمه أنت.
- إذا مرّت 24 ساعة دون تأكيد يصير «لم يكتمل». المدة تتغير من «الطلبات والرسالة» في الإعدادات.
- الكمية تُخصم من الصنف عند التأكيد، وترجع إذا أُلغي الطلب.

## النشر على سيرفر

تحتاج سيرفرًا عليه دوكر وذاكرة 2 غيغابايت أو أكثر، ودومينًا يشير إليه، والمنفذين 80 و443 مفتوحين. انسخ `.env.example` باسم `.env` واكتب فيه:

```bash
DOMAIN=example.com
HTTP_PORT=80
HTTPS_PORT=443
DB_PASSWORD=
ADMIN_EMAIL=
ADMIN_PASSWORD=
RESTAURANT_WHATSAPP=
```

ثم شغّل `docker compose up -d`. شهادة HTTPS تصدر وتتجدد تلقائيًا.

كلمة مرور قاعدة البيانات تُحدد قبل أول تشغيل، وتغييرها في الملف بعد ذلك لا يغيّرها في القاعدة.

## أوامر تحتاجها

**تجربة اللوحة ببيانات شهرين.** طلبات وعملاء وتقييمات وهمية، والأمر الثاني يحذفها كلها:

```bash
docker compose exec api npm run seed:demo
docker compose exec api npm run seed:demo -- --remove
```

**نسيت كلمة المرور.** يطبع كلمة جديدة ويُخرج الحساب من كل الأجهزة:

```bash
docker compose exec api npm run reset-password -- admin@example.com
```

**تحديث المشروع.** البيانات تبقى كما هي:

```bash
git pull
docker compose up -d --build
```

**نسخة احتياطية.** قاعدة البيانات ثم الصور:

```bash
docker compose exec db pg_dump -U shop -Fc -f /tmp/shop.dump shop
docker compose cp db:/tmp/shop.dump shop.dump
docker compose cp api:/data/uploads uploads
```

**استعادة النسخة،** على الجهاز نفسه أو على سيرفر جديد. تستبدل البيانات الموجودة:

```bash
docker compose cp shop.dump db:/tmp/shop.dump
docker compose exec db pg_restore -U shop -d shop --clean --if-exists /tmp/shop.dump
docker compose cp uploads/. api:/data/uploads
docker compose exec -u root api chown -R node:node /data/uploads
docker compose restart api web
```

الأمر `docker compose down` يوقف المشروع ويُبقي البيانات. إضافة `-v` إليه تحذفها نهائيًا.

## التطوير

تحتاج Node.js 22 أو أحدث، وقاعدة PostgreSQL:

```bash
docker run -d --name shop-dev -p 5432:5432 -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=shop postgres:17-alpine
```

الباك اند على المنفذ 4000:

```bash
cd backend
cp .env.example .env
npm install
npm run start:dev
```

والواجهة على المنفذ 3000، في نافذة ثانية:

```bash
cd frontend
npm install
npm run dev
```

في كل مجلد: `npm test` للاختبارات، و`npm run lint` و`npm run typecheck` لفحص الكود. بعد تعديل الجداول شغّل `npm run db:generate` في `backend`، والتغيير يُطبّق على القاعدة عند التشغيل التالي.

## تنظيم المشروع

الواجهة Next.js، والباك اند NestJS، وقاعدة البيانات PostgreSQL. كل ميزة في مجلد واحد:

```text
backend/
  src/features/     orders, catalog, offers, events, reviews, movements, team, settings ...
  src/database/     schema, sample menu, demo orders
  drizzle/          database migrations
frontend/
  src/app/          pages: (store) for customers, admin for staff
  src/features/     the same features, as screens
  src/components/   shared pieces, and the stained glass
gateway/            Caddy: the only way in from outside, and HTTPS
```

الحسابات المهمة، مثل سعر السلة وانتقال الطلب بين حالاته ونص رسالة الواتساب، في `backend/src/features/orders/domain` بعيدًا عن قاعدة البيانات، ولها اختباراتها.

مخطط قاعدة البيانات وشرح جداولها في [docs/database.md](docs/database.md).

</div>
