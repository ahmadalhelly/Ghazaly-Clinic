# موقع مركز د. محمد الغزالي

موقع مركز د. محمد الغزالي لجراحات التجميل (طنطا والتجمع الخامس والكشف الأونلاين)، ولوحة التحكم بتاعته وتطبيق الفريق. كله تطبيق واحد: Next.js + Payload + PostgreSQL، وبيانات العيادة (المواعيد والحجوزات والأسعار) في Notion.

## المحتوى

| المسار | فيه إيه |
|---|---|
| `src/app/(site)/` | صفحات الموقع العام |
| `src/app/(payload)/` | لوحة التحكم، وستايلها في `admin-styles/` |
| `src/payload/` | إعداد Payload: الـ collections والـ globals والـ migrations وصفحات اللوحة (`admin/views/`) |
| `src/features/` | كل ميزة في فولدر: الحجز، نور، الريلز، النتايج، الدخول بخطوتين... |
| `src/lib/` | الكلام مع Notion و n8n و Google و GitHub، والتواريخ، والأمان |
| `tests/` | اختبارات Vitest |
| `android/` | بناء الـ APK بتاع تطبيق الفريق |
| `deploy/` | ملفات السيرفر: Docker Compose والتحديث والباك أب |
| `docs/PROJECT.md` | كل القرارات اللي اتفقنا عليها |
| `docs/CODING_GUIDELINES.md` | قواعد كتابة الكود |

## التشغيل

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

الـ CI بيشغّل أول تلاتة على كل PR. نسّق الملفات اللي عدّلتها بـ `pnpm format <الملفات>`.

لما تغيّر schema (collection أو global): `pnpm payload migrate:create اسم-التغيير`، وبعد إضافة component للوحة: `pnpm generate:importmap`.

## النشر

كل merge على `main` بيبني صورة Docker على GHCR. السيرفر بيسحبها من صفحة «تحديث الموقع» في اللوحة، والخطوات في `deploy/README.md`.
