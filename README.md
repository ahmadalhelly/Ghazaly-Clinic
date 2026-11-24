# موقع مركز د. محمد الغزالي

موقع مركز د. محمد الغزالي لجراحات التجميل (طنطا والتجمع الخامس والكشف الأونلاين).

فيه هنا البروتوتايب المعتمد (اتجاه **Obsidian Glass**)، ولوحة التحكم الحقيقية (Next.js + Payload + PostgreSQL) في `src/`. الموقع العام لسه هيتنقل من البروتوتايب.

## المحتوى

| المسار | فيه إيه |
|---|---|
| `prototype/` | البروتوتايب: صفحة واحدة HTML و CSS و JS من غير أي framework |
| `prototype/assets/images/` | صور العيادة واللوجو (webp) |
| `prototype/assets/images/stand-in/` | صور مؤقتة من Unsplash للتخصصات والفروع والنتائج، لحد ما صور العيادة تيجي. المصادر في `CREDITS.md` جوه الفولدر |
| `admin-prototype/` | بروتوتايب لوحة التحكم: `index.html` و `styles.css` و `data.js` (بيانات تجريبية) و `app.js` |
| `src/` | الكود الحقيقي: لوحة التحكم، القراءة والكتابة في Notion، API الحجز المتساب، صفحة موافقة المريض |
| `tests/` | اختبارات Vitest |
| `docs/PROJECT.md` | ملف المشروع: كل القرارات اللي اتفقنا عليها |
| `docs/CODING_GUIDELINES.md` | قواعد كتابة الكود وهيكل الموقع الحقيقي |
| `docs/research/` | لوحة الإلهام وتحليل مواقع المنافسين |

## تشغيل البروتوتايب

محتاج Python 3 بس.

```sh
python3 prototype/build.py
```

الأمر ده بيطلّع `prototype/dist/ghazaly.html`، وهو ملف واحد فيه كل حاجة. افتحه في أي متصفح أو ابعته على واتساب.

علشان تعدّل، اشتغل على `index.html` و `styles.css` و `app.js` وبعدين اعمل build تاني. ملف `dist/` مش بيترفع على Git.

لوحة التحكم بنفس الطريقة: `python3 admin-prototype/build.py` بيطلّع `admin-prototype/dist/admin.html`.

## تشغيل لوحة التحكم

محتاج Node 22 و pnpm و PostgreSQL.

```sh
cp .env.example .env     # واملا القيم
pnpm install
pnpm payload migrate     # بيعمل الجداول
pnpm dev                 # http://localhost:3000/admin
```

أول حساب بيتعمل من شاشة الدخول بيبقى المالك (كل الصلاحيات).

قبل أي PR:

```sh
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

لما تغيّر schema (collection أو global): `pnpm payload migrate:create اسم-التغيير`، وبعد إضافة component للوحة: `pnpm generate:importmap`.

## الخطوة الجاية

نقل الموقع العام من البروتوتايب لـ `src/app/(site)`، وبعدها نسخة التطبيق الداخلي للفريق (PWA ثم APK).
