# قواعد كتابة الكود — موقع مركز د. محمد الغزالي

الملف ده هو المرجع الوحيد لطريقة كتابة الكود في المشروع. أي كود جديد أو تعديل لازم يمشي عليه، ولو قاعدة محتاجة تتغير بنغيرها هنا الأول وبعدين في الكود.

---

## 1. المبادئ الأساسية

1. **الكود يتقري قبل ما يتكتب.** اللي هييجي يعدل بعد سنة لازم يفهم الملف من غير ما يفتح عشر ملفات تانية.
2. **كل حاجة ليها مكان واحد.** البيانات من Notion بتدخل من باب واحد، الحجز بيطلع لـ n8n من باب واحد، الألوان في ملف واحد.
3. **البساطة قبل التجريد.** مفيش abstraction قبل ما نحتاجه فعلاً (قاعدة التكرار التالت، تحت في قسم 11).
4. **الحدود واضحة.** الواجهة ما تعرفش Notion، و Notion ما يعرفش الواجهة. في النص mapper بيحول.
5. **مفيش كود ميت.** اللي مش مستخدم يتمسح، مش يتعمله comment.
6. **الأمان جزء من الكود مش مرحلة بعده.** الموقع بيستقبل بيانات مرضى. أي PR فيه ثغرة معروفة ما يتعملهوش merge، حتى لو الميزة شغالة (قسم 9).

---

## 2. الـ Stack والأدوات

| الجزء | الاختيار | ملاحظة |
|---|---|---|
| Runtime | Node 22 LTS | الإصدار متثبت في `.nvmrc` |
| Package manager | pnpm | ممنوع `package-lock.json` أو `yarn.lock` |
| Framework | Next.js (App Router) + TypeScript | `strict: true` و `noUncheckedIndexedAccess: true` |
| CMS | Payload 3 جوه نفس تطبيق Next | للمحتوى بس: صفحات، مقالات، صور الحالات |
| Database | PostgreSQL | لـ Payload بس |
| بيانات العيادة | Notion (للقراءة) | أسعار، مواعيد، إجازات، فروع |
| الحجز | Server Action ← n8n webhook | n8n بيكتب في Notion ويبعت Telegram و WhatsApp |
| Styling | CSS Modules + design tokens (CSS variables) | ليه؟ قسم 7 |
| Validation | Zod | على كل حدود خارجية |
| Lint / Format | ESLint (flat config) + Prettier | ESLint في الـ CI. Prettier إعداداته في `.prettierrc.json` (من غير `;`، تنصيص مفرد، 150 حرف) وبيتشغل على الملفات اللي بتعدّلها بس: `pnpm format <الملفات>` |
| Tests | Vitest | Playwright لسه مش متضاف (قسم 12) |

أي مكتبة جديدة لازم يبقى ليها سبب مكتوب في الـ PR. مكتبة بنستخدم منها function واحدة غالباً مش محتاجينها.

---

## 3. هيكل المشروع

```
ghazaly-web/
├── src/
│   ├── app/
│   │   ├── (site)/                    # صفحات الموقع العامة
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx               # الرئيسية
│   │   │   ├── procedures/
│   │   │   │   ├── page.tsx
│   │   │   │   └── [slug]/page.tsx
│   │   │   ├── booking/page.tsx
│   │   │   ├── branches/page.tsx
│   │   │   └── doctor/page.tsx
│   │   ├── (payload)/                 # لوحة Payload (متولدة، ما بنعدلش فيها يدوي)
│   │   └── api/
│   │       └── revalidate/route.ts    # n8n بينادي هنا لما الداتا تتغير في Notion
│   │
│   ├── features/                      # كل ميزة في فولدر لوحدها
│   │   ├── booking/
│   │   │   ├── BookingForm.tsx
│   │   │   ├── BranchPicker.tsx
│   │   │   ├── booking-schema.ts      # Zod schema للفورم
│   │   │   ├── submit-booking.ts      # Server Action
│   │   │   └── n8n-client.ts          # المكان الوحيد اللي بيكلم n8n
│   │   ├── procedures/
│   │   ├── branches/
│   │   ├── gallery/
│   │   └── doctor/
│   │
│   ├── components/
│   │   ├── ui/                        # قطع عامة ما تعرفش حاجة عن العيادة
│   │   │   ├── Button/
│   │   │   │   ├── Button.tsx
│   │   │   │   └── Button.module.css
│   │   │   ├── GlassCard/
│   │   │   ├── Sheet/
│   │   │   ├── Chip/
│   │   │   └── HScroll/               # الكروت الأفقية على الموبايل
│   │   └── layout/
│   │       ├── Header/
│   │       ├── BottomNav/             # الشريط العائم وزرار الحجز في النص
│   │       └── Footer/
│   │
│   ├── lib/
│   │   ├── notion/
│   │   │   ├── client.ts              # المكان الوحيد اللي بيعمل import لـ @notionhq/client
│   │   │   ├── queries.ts             # getBranches(), getClosures(), ...
│   │   │   └── mappers.ts             # Notion page → domain type
│   │   ├── env.ts                     # قراية وفحص متغيرات البيئة
│   │   ├── dates.ts                   # أيام الأسبوع، الإجازات، التوقيت (Africa/Cairo)
│   │   └── seo.ts
│   │
│   ├── domain/                        # أنواع البيانات الأساسية بس، من غير منطق
│   │   ├── branch.ts
│   │   ├── procedure.ts
│   │   └── booking.ts
│   │
│   ├── payload/
│   │   ├── payload.config.ts
│   │   ├── collections/
│   │   └── globals/
│   │
│   └── styles/
│       ├── tokens.css                 # الألوان والمسافات والخطوط، light و dark
│       ├── globals.css                # reset + body + typography
│       └── glass.css                  # وصفة الـ glass المشتركة
│
├── public/
│   └── images/                        # صور العيادة بس (قسم 7.5)
├── tests/                             # اختبارات Vitest
├── docs/
│   └── CODING_GUIDELINES.md
├── .env.example
└── README.md
```

صفحات لوحة التحكم في `src/payload/admin/views/`: ملف الصفحة (`Bookings.tsx`) بيجيب البيانات ويركّب، وأجزاءها في فولدر بنفس الاسم بحروف صغيرة (`views/bookings/`). الستايل في `src/app/(payload)/admin-styles/` وألوانه كلها من `tokens.css` اللي جنبه.

### اتجاه الـ imports (أهم قاعدة في الهيكل)

```
app  →  features  →  components/ui , lib , domain
```

- `app/` بيركّب الصفحات من الـ features، وما فيهوش منطق.
- feature **ما تعملش import** من feature تانية. لو اتنين محتاجين نفس الحاجة، بتطلع لـ `lib/` أو `components/ui/`.
- `components/ui/` ما يعملش import من `features/` ولا `lib/notion/` أبداً. بياخد props وبس.
- `domain/` ما بيعملش import من أي حاجة.
- القاعدة دي متطبقة بـ ESLint (`import/no-restricted-paths`)، مش بالذوق.

---

## 4. التسمية

### الملفات
- Component: `PascalCase.tsx` ومعاه `PascalCase.module.css` لو ليه ستايل.
- أي ملف تاني: `kebab-case.ts` واسمه بيقول هو بيعمل إيه (`submit-booking.ts` مش `actions.ts`).
- ممنوع ملفات اسمها `utils.ts` أو `helpers.ts` أو `common.ts`. دي بتتحول لمخزن كراكيب. الـ function بتروح ملف باسم موضوعها (`dates.ts`, `phone.ts`).

### الكود
- Types و components: `PascalCase`. من غير `I` قبل الـ interface ومن غير `Type` في الآخر.
- Functions و variables: `camelCase`. الـ function فعل (`getBranches`, `formatPhone`).
- Booleans: `is` / `has` / `can` (`isClosed`, `hasOnlineSlot`).
- Constants حقيقية على مستوى الملف: `UPPER_SNAKE_CASE`.
- ممنوع الأسماء العامة: `data`, `info`, `item`, `obj`, `handleData`, `processStuff`, `temp`.
- ممنوع الاختصارات اللي مش واضحة (`br`, `p`, `proc`). المثال الوحيد المسموح `i` في loop قصير.

### قاموس المصطلحات (نفس الكلمة في كل حتة)

| عربي | في الكود |
|---|---|
| عملية / إجراء | `procedure` |
| قسم العمليات | `procedureCategory` |
| فرع | `branch` |
| كشف / استشارة | `consultation` |
| كشف أونلاين | `consultation` بـ `mode: 'online'` |
| حجز | `booking` |
| يوم إجازة / غلق | `closure` |
| سعر الكشف | `consultationFee` |
| مستشفى | `hospital` |
| حالة قبل وبعد | `caseStudy` |

لو ظهر مصطلح جديد بيتضاف هنا الأول.

---

## 5. TypeScript

- مفيش `any`. لو النوع مش معروف فعلاً: `unknown` وبعدين نفحصه.
- مفيش `as` إلا في مكان واحد موثق السبب. أغلب الحالات Zod أو type guard أحسن.
- مفيش `enum`. نستخدم union من strings: `type ConsultationMode = 'clinic' | 'online'`.
- أي بيانات جاية من برة (Notion، n8n، الفورم، query params) بتعدي على Zod schema قبل ما تتستخدم.
- الأنواع في `domain/` بتوصف البيانات زي ما الموقع محتاجها، مش زي ما Notion بيرجعها.
- الـ return type بيتكتب صريح على أي function بتتصدّر من `lib/` أو `features/`.

---

## 6. React و Next.js

- **Server Component هو الأصل.** `'use client'` بس للحاجات اللي محتاجة تفاعل (الفورم، الشيت، اختيار الفرع)، وبتبقى أصغر component ممكن.
- مفيش جلب بيانات في `useEffect`. البيانات بتتجاب في Server Component وتنزل props.
- الـ component الواحد مسؤول عن حاجة واحدة. لو عدّى ~150 سطر غالباً محتاج يتقسم.
- Props بتتكتب كـ `type Props = {...}` فوق الـ component في نفس الملف.
- مفيش prop drilling أعمق من مستويين. الحل composition (`children`) قبل Context.
- Context بس للحاجات العامة فعلاً (مثلاً حالة شيت الحجز المفتوح). مفيش global state library.
- `export default` بس في الملفات اللي Next بيطلبها (`page.tsx`, `layout.tsx`, `route.ts`). غير كده `export` باسم.
- مفيش `index.ts` اللي بيعمل re-export لكل حاجة (barrel files). الـ import بيبقى من الملف نفسه.
- الـ caching صريح: كل query من Notion ليها `tag`، و `/api/revalidate` بيمسحها لما n8n يقول إن الداتا اتغيرت.

---

## 7. الستايل والتصميم

### ليه CSS Modules؟
الـ glass effects والـ dark mode محتاجين CSS حقيقي (backdrop-filter، طبقات، gradients). CSS Modules بتخلي الـ JSX نضيف والستايل جنب الـ component، ومفيش تصادم أسماء.

### القواعد
1. **مفيش لون خام برة `tokens.css`.** لا hex ولا rgb. كله `var(--...)`.
2. **الـ dark mode من الـ tokens بس.** `tokens.css` فيه `:root` للفاتح، و `@media (prefers-color-scheme: dark)` و `[data-theme="dark"]` للغامق. أي component بيكتب `@media (prefers-color-scheme: dark)` بنفسه ده bug.
3. **RTL بالـ logical properties:** `margin-inline-start`, `padding-inline`, `inset-inline-end`. ممنوع `left` / `right` / `margin-left`.
4. وصفة الـ glass مكتوبة مرة واحدة في `glass.css` (أو `GlassCard`) وبتتعاد، مش بتتنسخ.
5. المسافات والـ radius والـ shadows من الـ tokens (`--space-3`, `--radius-lg`).
6. Mobile first: الستايل الأساسي للموبايل و `@media (min-width: ...)` للشاشات الأكبر.
7. ممنوع `!important` إلا لو بنغطي على مكتبة خارجية، ومعاه سطر يقول ليه.

### 7.4 لوحة التحكم: أخطاء شكل اتكررت، وممنوع ترجع
1. **أي نافذة (sheet أو dialog) بتتفتح بـ `SheetLayer` من `ui/Sheet.tsx`.** الكروت فيها `backdrop-filter`، وده بيخلي أي عنصر `position: fixed` جواها يتقص على حدود الكارت، فالنافذة تطلع مقصوصة وباقي الصفحة باين تحتها.
2. **خانة الاختيار (checkbox أو radio) جوه `.gz-field` بتفضل 20px.** ستايل الخانات النصية بيمطها لمربع فاضي عريض. مجموعة اختيارات كتير تبقى `fieldset.gz-field` فيها `legend` و `.gz-pick__list`.
3. **صف الشهور أو الفترات الطويل ياخد `gz-chips--wrap`**، عشان على الويب ينزل لسطر تاني بدل ما الشهور تستخبى برة الكارت. على الموبايل بيفضل يتسحب للجنب.
4. **قبل تسليم أي شغل في الواجهة اتأكد من الشكل على 390px و 1440px**: النوافذ، الخانات، الجداول، وصفوف الشهور. لو مفيش متصفح، راجع الـ CSS اللي اتغير قاعدة قاعدة وقول بوضوح إن الشكل ما اتشافش.

### 7.5 الصور
- صور العيادة نفسها بس. ممنوع stock photos.
- ممنوع أي صورة فيها جسم مكشوف، وممنوع ستات شعرها مكشوف.
- دايماً `next/image` بـ `width` و `height` أو `fill` جوه حاوية مقاساتها معروفة، و `alt` بالعربي بيوصف الصورة فعلاً.

---

## 8. البيانات والتكاملات

- **Notion هو مصدر الحقيقة** للأسعار والمواعيد والإجازات والفروع. ممنوع نكتب الداتا دي hard-coded في الكود (البروتوتايب عامل كده في `app.js` والكلام ده هيتشال).
- `lib/notion/` هو المكان الوحيد اللي يعرف أسماء الـ properties في Notion. لو حد غيّر اسم عمود في Notion، التعديل في `mappers.ts` بس.
- الـ mapper بيتعامل مع الحقول الناقصة بهدوء (قيمة افتراضية أو يستبعد الصف) ومايوقعش الصفحة.
- الأسعار مش بتظهر للعامة إلا سعر الكشف.
- **الحجز:** الفورم ← `submitBooking` (Server Action) ← Zod ← `n8n-client.ts` ← webhook. الطلب بيتبعت بـ header سري و `idempotencyKey` عشان الضغط مرتين ما يعملش حجزين.
- الـ secrets في `lib/env.ts` بتتقري وتتفحص بـ Zod أول ما السيرفر يقوم. ممنوع `process.env.X` في أي مكان تاني. وممنوع أي secret يبدأ بـ `NEXT_PUBLIC_`.
- التوقيت دايماً `Africa/Cairo`، وكل حسابات الأيام في `lib/dates.ts`.

### الأخطاء
- بنمسك الخطأ في المكان اللي نقدر نعمل فيه حاجة مفيدة (نعرض رسالة، نرجّع fallback)، مش `try/catch` حوالين كل سطر.
- رسايل الخطأ اللي بتظهر للزائر بالعربي وواضحة ("حصلت مشكلة في الإرسال، جرّب تاني أو كلمنا واتساب"). التفاصيل التقنية للـ log بس.
- مفيش `console.log` في الكود اللي بيتعمله merge. فيه logger صغير في `lib/` لو احتجنا.

---

## 9. الأمان

الموقع بيستقبل أسماء وأرقام تليفونات وأسئلة طبية. البيانات دي بيانات صحية حساسة، وقانون حماية البيانات الشخصية المصري (151 لسنة 2020) بيعاملها كده. القواعد دي إلزامية، ومفيش "هنظبطها بعدين".

### 9.1 أي حاجة جاية من برة مش موثوق فيها
- كل input بيعدي على Zod **في السيرفر**. الـ validation اللي في المتصفح للراحة بس وسهل يتخطى.
- الـ Server Action عبارة عن endpoint عام، وأي حد يقدر يناديه من غير الفورم. لازم يعمل validation وrate limit لوحده، وما يعتمدش على حقول مخفية أو قيم جاية من الصفحة (زي السعر أو الفرع المسموح).
- الـ schemas بتستخدم `.strict()` علشان أي حقل زيادة يترفض، وكل string ليه حد أقصى للطول.
- مفيش `eval` ولا `new Function` ولا `dangerouslySetInnerHTML`. الاستثناء الوحيد هو الـ rich text الجاي من Payload، وده بيعدي على الـ serializer بتاعه مش HTML خام.
- اللينكات اللي جاية من المحتوى بتتفحص إن أولها `https://` أو `/` قبل ما تتحط في `href`.

### 9.2 فورم الحجز
- Rate limit على الـ IP وعلى رقم التليفون (مثلًا 5 طلبات في الساعة)، وحقل honeypot مخفي، و Cloudflare Turnstile قبل الإرسال.
- بنطلب أقل بيانات ممكنة: الاسم، والتليفون، والفرع، والعملية، وملاحظة اختيارية. مفيش صور طبية من الموقع في المرحلة الأولى.
- كل طلب ليه `idempotencyKey`، والرد للزائر ما بيكشفش إذا كان الرقم مسجل قبل كده.

### 9.3 الأسرار والتكاملات
- الأسرار في `.env` على السيرفر بس، ومتسجلة أسماؤها من غير قيم في `.env.example`. ملف `.env` ما يترفعش على Git أبدًا، ولو اترفع بالغلط المفتاح بيتغير فورًا، مش يتمسح من الـ history بس.
- الـ webhook بتاع n8n و `/api/revalidate` بيتطلب فيهم header سري، وبيتقارن بـ `crypto.timingSafeEqual`. أي طلب من غيره بيرجع 401 من غير تفاصيل.
- مفتاح Notion صلاحيته قراية بس، وعلى الداتابيز اللي الموقع محتاجها بس.
- Paymob (المرحلة 2): بنتأكد من الـ HMAC في كل callback، والمبلغ بيتحسب في السيرفر، عمره ما بيتاخد من المتصفح.

### 9.4 لوحة Payload والداتابيز
- لوحة الأدمن ورا Cloudflare Access، ومش ظاهرة للعامة. وفيه `maxLoginAttempts` و `lockTime` ضد تخمين الباسورد.
- كل مستخدم بياخد أقل صلاحية محتاجها. المحرر يعدل المحتوى، وما يقدرش يضيف مستخدمين.
- PostgreSQL مش مفتوح على الإنترنت، بيسمع على شبكة Docker الداخلية بس، ويوزر التطبيق مش superuser.
- نسخة احتياطية مشفرة كل يوم برة السيرفر، ونجرب الاسترجاع منها مرة كل شهر.

### 9.5 الرفع والصور
- Payload بيقبل `image/webp` و `image/jpeg` و `image/png` بس، وبحد أقصى للحجم. كل صورة بيتعاد ترميزها بـ sharp، وده بيمسح بيانات EXIF (المكان ونوع الموبايل).
- صور قبل وبعد ما بتتنشرش غير بموافقة مكتوبة من المريض، والنسخة الأصلية ما بتتعرضش للعامة.

### 9.6 الهيدرز والكوكيز
- CSP بـ nonce، من غير `unsafe-inline` في السكريبتات، و `frame-ancestors 'none'`.
- `Strict-Transport-Security` و `X-Content-Type-Options: nosniff` و `Referrer-Policy: strict-origin-when-cross-origin`، و `Permissions-Policy` بتقفل الكاميرا والمايك والموقع.
- أي كوكي يبقى `HttpOnly` و `Secure`. كوكي جلسة لوحة التحكم `SameSite=Strict`، وأي كوكي تاني على الموقع العام `SameSite=Lax`. و `csrf`/`cors` في Payload مقفولين على دومين الموقع. مفيش بيانات شخصية في `localStorage`، وده يشمل محادثات نور.

### 9.7 الأخطاء والـ logs
- الزائر عمره ما يشوف stack trace أو رسالة خطأ من الداتابيز.
- الـ logs ما فيهاش أرقام تليفونات ولا أسماء كاملة. الرقم بيتكتب `010****8856`.

### 9.8 المكتبات
- ملف `pnpm-lock.yaml` بيترفع على Git، وفي الـ CI بنستخدم `pnpm install --frozen-lockfile`.
- `pnpm audit --audit-level=high` بيتشغل في الـ CI على كل المكتبات، حتى أدوات التطوير. أي ثغرة high أو critical بتوقف الـ merge؛ اللي جاية من جوه Payload بتتقفل بـ `pnpm.overrides` في `package.json` لحد ما Payload يحدّثها.
- قبل ما نضيف أي مكتبة جديدة بنشوف هي متصانة ولا لأ، وعدد تحميلاتها، وهل بتحتاج صلاحيات غريبة وقت التثبيت (`postinstall`).

### 9.9 السيرفر
- دخول SSH بالمفاتيح بس، و root ممنوع يدخل مباشرة، و fail2ban شغال.
- الفايرول مقفول غير على 80 و 443 و SSH، والسيرفر بيقبل طلبات الويب من عناوين Cloudflare بس.
- التطبيق شغال في Docker بيوزر عادي مش root، والتحديثات الأمنية للسيستم بتنزل أوتوماتيك.

### 9.10 لوحة التحكم

- **كل مدخل بيتفحص على السيرفر بـ Zod**، حتى لو جاي من فورم في اللوحة. الـ hidden inputs بيانات من المستخدم، مش بيانات موثوقة.
- **كل Server Action وكل route بيعمل auth وصلاحية بنفسه** (`requirePermission` في `payload/admin/session.ts`). إخفاء الزرار من الواجهة مش حماية.
- **أي id جاي من الواجهة بيتأكد إنه تابع للمكان الصح** قبل الكتابة. مثلاً `retrievePageIn` بيتأكد إن صفحة Notion جوه الجدول المتوقع.
- **البيانات الحساسة بتتجاب من السيرفر**، مش من الفورم. رقم المريض في رسالة واتساب بيتقري من Notion، مش من الطلب.
- **الـ endpoints العامة** (`app/api/public/*`) لازم يكون فيها: فحص Origin، rate limit، حد لحجم الـ body، ورد من غير تفاصيل داخلية.
- **مفيش حد يوسّع صلاحياته بنفسه:** الأدوار للمالك بس، ومدير الفريق ما يقدرش يغيّر دوره ولا يعمل مالك.
- **ملفات المرضى** (موافقات، أرقام) ما تتقريش غير بصلاحية `patientData`. ممنوع رفع SVG.
- **المفاتيح** في `lib/env.ts` أو متشفرة في `integrations` (AES-256-GCM). عمرها ما تترجع للمتصفح ولا تتكتب في log.

---

## 10. الكود اللي ما يبانش إنه متولّد

دي أكتر حاجات بتفضح إن الكود معمول بالـ AI أو معمول على عجل، وكلها ممنوعة:

1. **Comments بتعيد اللي الكود قايله.** `// increment counter` فوق `count++`. الـ comment بيشرح *ليه* مش *إيه*، ولو الكود واضح مفيش comment.
2. **عناوين زخرفية** زي `// ===== HELPERS =====` أو `/* ---------- Section ---------- */`. لو الملف محتاج عناوين يبقى محتاج يتقسم.
3. **JSDoc على كل function** حتى اللي اسمها شارح نفسها. JSDoc بس للـ public API اللي فيه حاجة مش واضحة.
4. **Emoji** في الكود أو الـ logs أو رسايل الـ commits.
5. **أسماء عامة** (قسم 4) و functions بتعمل كل حاجة (`handleEverything`).
6. **Abstraction قبل وقته:** factory لحاجة بتتعمل مرة، أو component بـ 15 prop عشان "يبقى flexible".
7. **دفاع زيادة عن اللزوم:** فحص null لحاجة TypeScript ضامن إنها موجودة، أو `try/catch` بيبلع الخطأ ويكمّل.
8. **TODO من غير صاحب:** لو فيه TODO لازم يبقى `// TODO(ahmad): ...` ومعاه سبب، أو يتعمل issue بدل منه.
9. **كود متعلّق** (commented-out). Git فاكره، امسحه.
10. **أسلوب مختلف من ملف للتاني.** نفس المشكلة بتتحل بنفس الطريقة في كل المشروع. لو لقيت طريقتين، وحّدهم.
11. **README أو PR description مليان كلام تسويقي.** نكتب زي ما مهندس بيكلم مهندس: إيه اتغير، وليه، وإزاي تجربه.
12. **أرقام سحرية.** `if (count > 5)` من غير ما نعرف 5 دي إيه. الرقم بيبقى constant باسم بيشرحه (`MAX_BOOKINGS_PER_HOUR`).
13. **تداخل عميق.** `if` جوه `if` جوه loop. الحالات الغلط بتخرج بدري بـ return، والمسار الطبيعي يفضل على الشمال.
14. **Function بتعمل أكتر من حاجة.** لو اسمها محتاج "و" (`validateAndSaveAndNotify`) يبقى لازم تتقسم.

---

## 11. قواعد الـ Refactoring

1. **الـ refactor في commit لوحده.** commit بيغير شكل الكود ما يغيرش سلوكه، و commit بيغير السلوك ما يعيدش ترتيب الكود. ده بيخلي المراجعة والرجوع سهلين.
2. **قاعدة التكرار التالت.** أول مرة تكتب، تاني مرة تنسخ وتلاحظ، تالت مرة تطلّع حاجة مشتركة.
3. **حدود التقسيم:** ملف عدّى ~250 سطر، أو component عدّى ~150، أو function عدّت ~40 سطر أو 3 مستويات تداخل، ده إشارة إنه محتاج يتقسم. مش قانون أعمى، بس لازم سبب لو عدّيناه.
4. **سيب المكان أنضف شوية من ما لقيته**، بس جوه نطاق الملف اللي بتشتغل فيه. Refactor كبير ليه PR لوحده.
5. **إعادة التسمية بتتعمل في كل المشروع مرة واحدة**، مش نص الملفات بالاسم القديم ونصها بالجديد.
6. **قبل أي refactor في منطق مهم** (الحجز، حساب الأيام المتاحة، الـ mappers) لازم يبقى عليه test الأول.
7. **مفيش refactor لكود ما فهمناهوش.** اقرا الأول، اسأل لو مش واضح.

### البروتوتايب
الموقع العام ولوحة التحكم اتبنوا في `src/`، وفولدرات `prototype/` و `admin-prototype/` اتشالت من الريبو. لو احتجت ترجع لها هتلاقيها في تاريخ Git.

---|---|
| `BR` (الفروع والمواعيد) في `app.js` | Notion ← `lib/notion/queries.ts` ← `features/branches` |
| `PROCS` (العمليات) | Payload collection `procedures` (المحتوى) + Notion (السعر) |
| ألوان الـ theme في الـ CSS | `styles/tokens.css` |
| الشريط السفلي وزرار الحجز | `components/layout/BottomNav` |
| فورم الحجز وشيت الفروع | `features/booking` |
| رابط واتساب ثابت | `lib/env.ts` (رقم الواتساب في env) |

---

## 12. الاختبارات

- **Vitest** للمنطق: الـ mappers، حساب الأيام المتاحة والإجازات، الـ Zod schemas. دي الحاجات اللي لو باظت محدش هياخد باله غير لما مريض يحجز في يوم إجازة.
- **Playwright لسه مش متضاف.** لحد ما يتضاف، أي تغيير في الشكل بيتجرب يدوي على موبايل وديسكتوب، فاتح وغامق، ويتعرض صوره قبل الـ merge. أول سيناريوهات هنضيفها: الرئيسية على موبايل، الحجز من أوله لآخره (مع n8n وهمي)، والـ dark mode.
- مفيش snapshot tests للـ components.
- اسم الـ test جملة بتوصف السلوك: `it('excludes closure days from available dates')`.

---

## 13. Git و الـ Pull Requests

- `main` محمي. مفيش push مباشر.
- اسم الـ branch: `feat/booking-form`, `fix/dark-mode-images`, `refactor/notion-mappers`.
- رسالة الـ commit والـ merge بالعربي: سطر أول قصير بيقول إيه اتغير، وتحته نقط تبدأ بـ `- `. النقط دي هي اللي بتظهر في صفحة «تحديث الموقع» في اللوحة، فبتتكتب للي هيقراها مش للمبرمج.
- PR صغير وبيعمل حاجة واحدة. فيه: إيه اتغير، ليه، وإزاي تجربه، وصورة لو فيه تغيير في الشكل (موبايل + dark).
- الـ CI (`.github/workflows/checks.yml`) لازم يعدّي: `typecheck`, `lint`, `test`, `audit`، وكل الـ migrations على Postgres فاضي. `images.yml` بيشغّله قبل ما يبني الصورة، فنسخة فيها فحص فاشل ما بتنزلش. شغّل `build` محلي قبل أي PR بيغيّر config أو dependencies.

---

## 14. قبل ما تقول "خلصت"

- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm build` شغالين.
- [ ] مفيش لون خام، ولا `left`/`right`، ولا `console.log`، ولا `any`.
- [ ] الصفحة متجربة على موبايل (375px) فاتح وغامق.
- [ ] مفيش import بيكسر اتجاه الطبقات (قسم 3).
- [ ] أي مصطلح جديد اتضاف للقاموس، وأي env جديد اتضاف لـ `.env.example`.
- [ ] الـ comments اللي فاضلة بتشرح "ليه" بس.
- [ ] أي input جديد بيعدي على Zod في السيرفر، وأي endpoint جديد عليه rate limit أو secret.
- [ ] مفيش أسرار ولا بيانات مرضى في الكود أو الـ logs أو الـ commits.
- [ ] `pnpm audit` نضيف، وأي مكتبة جديدة متراجعة.
- [ ] أي PR بيلمس الحجز أو الرفع أو الأدمن أو الهيدرز، اتعمله security review قبل الـ merge.
