import { EditList } from '../../edit/EditList'
import { EditField, EditToggle } from '../../edit/fields'
import { Card } from '../../ui/Card'
import { Empty } from '../../ui/Status'
import { type Context, NewButton, Thumb } from './parts'

export async function Hero({ home, admin }: Context) {
  return (
    <Card title="الواجهة" help="أول ما يراه الزائر عند فتح الموقع.">
      <div className="gz-fields">
        <EditField slug="home" path="hero.eyebrow" label="السطر الصغير فوق العنوان" value={home.hero?.eyebrow} />
        <EditField slug="home" path="hero.title" label="العنوان" value={home.hero?.title} hint="يظهر كلمةً كلمة بتأثير ضبابي." />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="hero.text" kind="area" label="النص" value={home.hero?.text} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="hero.primaryCta" label="نص زرار الحجز" value={home.hero?.primaryCta} />
        <EditField slug="home" path="hero.secondaryCta" label="الزرار التاني" value={home.hero?.secondaryCta} />
      </div>
      <div className="gz-list-row">
        <Thumb media={home.hero?.background} icon="image" />
        <span className="gz-grow">
          <b>صورة الخلفية</b>
          <small>صور العيادة الفعلية فقط، وتُراجع قبل الرفع</small>
        </span>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/globals/home`}>
          غيّر الصورة
        </a>
      </div>
    </Card>
  )
}

export async function Counters({ home }: Context) {
  return (
    <Card title="العدادات" help="استخدم أرقامًا موثقة فقط، وأخفِ أي رقم غير مؤكد.">
      <EditList
        slug="home"
        path="counters"
        rows={(home.counters ?? []).map(({ id, value, suffix, label, visible }) => ({
          id,
          value,
          suffix: suffix ?? '',
          label,
          visible: visible ?? true,
        }))}
        columns={[
          { name: 'value', kind: 'number', label: 'الرقم', width: 64 },
          { name: 'suffix', kind: 'text', label: 'اللاحقة', width: 76 },
          { name: 'label', kind: 'text', label: 'العنوان' },
          { name: 'visible', kind: 'switch', label: 'ظاهر' },
        ]}
        blank={{ value: 0, suffix: '', label: '', visible: true }}
        addLabel="عداد جديد"
      />
    </Card>
  )
}

export async function Specialties({ req, admin, home }: Context) {
  const { docs } = await req.payload.find({ collection: 'procedure-categories', sort: '_order', limit: 50, depth: 1, draft: true, req })
  const counts = await Promise.all(docs.map((doc) => req.payload.count({ collection: 'procedures', where: { category: { equals: doc.id } }, req })))
  return (
    <>
      <Card
        title="عجلة التخصصات"
        help="هذا الترتيب هو ترتيب العجلة على الموقع، وتُدار العمليات من داخل كل تخصص."
        action={<NewButton href={`${admin}/collections/procedure-categories/create`} label="تخصص جديد" />}
      >
        {docs.length === 0 ? (
          <Empty title="لسه مفيش تخصصات" />
        ) : (
          <div className="gz-item-list">
            {docs.map((doc, index) => (
              <div key={doc.id} className="gz-item">
                <Thumb media={doc.image} icon="image" />
                <div className="gz-grow">
                  <b>{doc.name}</b>
                  <small>
                    {doc.term && <span className="gz-ltr">{doc.term} · </span>}
                    <span className="gz-num">{counts[index]?.totalDocs ?? 0}</span> عمليات
                  </small>
                </div>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedures?where[category][equals]=${doc.id}`}>
                  العمليات
                </a>
                <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedure-categories/${doc.id}`}>
                  عدّل
                </a>
              </div>
            ))}
          </div>
        )}
        <div className="gz-card-foot">
          <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/collections/procedure-categories`}>
            غيّر الترتيب
          </a>
        </div>
      </Card>
      <Card title="إحساس العجلة">
        <EditToggle slug="home" path="dial.sound" label="صوت التكة" help="يعمل بعد أول تفاعل من الزائر مع الصفحة." checked={home.dial?.sound} />
        <EditToggle slug="home" path="dial.haptics" label="الاهتزاز على الموبايل" checked={home.dial?.haptics} />
      </Card>
    </>
  )
}

export async function Doctor({ home, site, admin }: Context) {
  return (
    <Card title="عن الدكتور">
      <div className="gz-fields">
        <EditField slug="site-settings" path="doctorTitle" label="اللقب الرسمي" value={site.doctorTitle} />
        <EditField slug="home" path="doctor.name" label="الاسم" value={home.doctor?.name} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="doctor.text" kind="area" label="النبذة" value={home.doctor?.text} />
      </div>
      <div className="gz-fields">
        <EditField slug="home" path="doctor.quote" kind="area" label="كلمة الدكتور" value={home.doctor?.quote} />
      </div>
      <p className="gz-muted">معلومات سريعة</p>
      <EditList
        slug="home"
        path="doctor.facts"
        rows={(home.doctor?.facts ?? []).map(({ id, label, value }) => ({ id, label, value }))}
        columns={[
          { name: 'label', kind: 'text', label: 'العنوان' },
          { name: 'value', kind: 'text', label: 'القيمة' },
        ]}
        blank={{ label: '', value: '' }}
        addLabel="سطر جديد"
      />
      <p className="gz-muted">صفحة الدكتور: لينك «السيرة الكاملة» بيظهر في الرئيسية أول ما تكتب السيرة أو المؤهلات.</p>
      <div className="gz-fields">
        <EditField
          slug="home"
          path="doctor.story"
          kind="area"
          label="السيرة الكاملة"
          value={home.doctor?.story}
          maxLength={5000}
          hint="سطر فاضي بين كل فقرة والتانية."
        />
      </div>
      <p className="gz-muted">المسيرة والمؤهلات، الأحدث فوق</p>
      <EditList
        slug="home"
        path="doctor.career"
        wrap
        rows={(home.doctor?.career ?? []).map(({ id, period, title, place }) => ({ id, period: period ?? '', title, place: place ?? '' }))}
        columns={[
          { name: 'period', kind: 'text', label: 'السنة', width: 96 },
          { name: 'title', kind: 'text', label: 'المؤهل أو المنصب' },
          { name: 'place', kind: 'text', label: 'المكان' },
        ]}
        blank={{ period: '', title: '', place: '' }}
        addLabel="مؤهل جديد"
      />
      <div className="gz-list-row">
        <Thumb media={home.doctor?.photo} icon="image" />
        <span className="gz-grow">
          <b>صور الدكتور</b>
          <small>الصورة الرئيسية ومعرض صفحة الدكتور</small>
        </span>
        <a className="gz-btn gz-btn--ghost gz-btn--sm" href={`${admin}/globals/home`}>
          غيّر الصور
        </a>
      </div>
    </Card>
  )
}

export async function Footer({ home, site }: Context) {
  return (
    <Card title="الفوتر">
      <div className="gz-fields">
        <EditField slug="home" path="footerQuestion" label="السؤال الكبير" value={home.footerQuestion} />
        <EditField slug="site-settings" path="whatsapp" label="واتساب" value={site.whatsapp} dir="ltr" />
      </div>
      <div className="gz-fields">
        <EditField slug="site-settings" path="instagram" label="إنستجرام" value={site.instagram} dir="ltr" />
        <EditField slug="site-settings" path="tiktok" label="تيك توك" value={site.tiktok} dir="ltr" />
        <EditField slug="site-settings" path="youtube" label="يوتيوب" value={site.youtube} dir="ltr" />
        <EditField slug="site-settings" path="facebook" label="فيسبوك" value={site.facebook} dir="ltr" />
      </div>
      <div className="gz-fields">
        <EditField slug="site-settings" path="slogan" label="الشعار" value={site.slogan} hint="يظهر بخط Bodoni المائل." dir="ltr" />
      </div>
    </Card>
  )
}
