import { createLocalReq, type Payload, type PayloadRequest } from 'payload'

// First content of the public site, taken from the approved Obsidian Glass v2 prototype.
// It only fills what is still empty, so anything the clinic already edited in the dashboard stays.

type Specialty = {
  name: string
  term: string
  summary: string
  procedures: { title: string; term?: string; slug: string }[]
}

const SPECIALTIES: Specialty[] = [
  {
    name: 'نحت وشد الجسم',
    term: 'Vaser',
    summary: 'شفط ونحت الدهون بالفيزر، وشد البطن والفخذين والذراعين، وعلاج الليبيديما.',
    procedures: [
      { title: 'شفط الدهون بالفيزر', term: 'Vaser', slug: 'vaser-liposuction' },
      { title: 'شد البطن', slug: 'tummy-tuck' },
      { title: 'شد الفخذين', slug: 'thigh-lift' },
      { title: 'شد الذراعين', slug: 'arm-lift' },
      { title: 'علاج الليبيديما', slug: 'lipedema' },
    ],
  },
  {
    name: 'الوجه والجفون',
    term: 'Deep Plane',
    summary: 'شد الوجه والرقبة بتقنية Deep Plane، والجفون العلوية والسفلية، وشفط اللغد.',
    procedures: [
      { title: 'شد الوجه والرقبة', term: 'Deep Plane', slug: 'deep-plane-facelift' },
      { title: 'الجفون العلوية', slug: 'upper-blepharoplasty' },
      { title: 'الجفون السفلية', slug: 'lower-blepharoplasty' },
      { title: 'شفط اللغد', slug: 'double-chin-liposuction' },
    ],
  },
  {
    name: 'الثدي',
    term: 'Natural Lift',
    summary: 'التكبير، والشد والرفع بتقنية Natural Lift، والتصغير مع الشد.',
    procedures: [
      { title: 'التكبير', slug: 'breast-augmentation' },
      { title: 'الشد والرفع', term: 'Natural Lift', slug: 'breast-lift' },
      { title: 'التصغير والشد', slug: 'breast-reduction' },
    ],
  },
  {
    name: 'الأنف والأذن',
    term: 'Piezo',
    summary: 'تجميل الأنف بتقنية Piezo، وتضييق فتحات الأنف، وتصحيح الأذن البارزة.',
    procedures: [
      { title: 'تجميل الأنف', term: 'Piezo', slug: 'rhinoplasty' },
      { title: 'تضييق فتحات الأنف', slug: 'alar-reduction' },
      { title: 'الأذن البارزة', slug: 'otoplasty' },
    ],
  },
  {
    name: 'حقن الدهون الذاتية',
    term: 'Lipofilling',
    summary: 'نقل دهونك للوجه أو المؤخرة أو اليدين، بنتيجة طبيعية لأنها من جسمك.',
    procedures: [
      { title: 'الوجه', slug: 'facial-fat-grafting' },
      { title: 'المؤخرة', term: 'BBL', slug: 'bbl' },
      { title: 'اليدين', slug: 'hand-fat-grafting' },
    ],
  },
  {
    name: 'للرجال',
    term: 'Men',
    summary: 'علاج التثدي ونحت البطن الرباعي، بخطة مخصوصة لجسم الراجل.',
    procedures: [
      { title: 'علاج التثدي', term: 'Gynecomastia', slug: 'gynecomastia' },
      { title: 'نحت البطن الرباعي', term: 'Six-pack', slug: 'six-pack' },
    ],
  },
]

const REELS: { title: string; shortTitle: string; procedureSlug?: string }[] = [
  { title: 'شفط الدهون بالفيزر: مين يناسبه؟', shortTitle: 'الفيزر', procedureSlug: 'vaser-liposuction' },
  { title: 'شد الوجه Deep Plane في دقيقة', shortTitle: 'شد الوجه', procedureSlug: 'deep-plane-facelift' },
  { title: 'أسئلة بتتسأل قبل تجميل الأنف', shortTitle: 'تجميل الأنف', procedureSlug: 'rhinoplasty' },
  { title: 'إزاي تجهز لأول كشف أونلاين', shortTitle: 'الكشف أونلاين' },
  { title: 'التعافي بعد شد البطن', shortTitle: 'شد البطن', procedureSlug: 'tummy-tuck' },
  { title: 'علاج التثدي للرجال', shortTitle: 'التثدي', procedureSlug: 'gynecomastia' },
]

const HOME = {
  hero: {
    eyebrow: 'مدرس واستشاري جراحات التجميل · كلية الطب',
    title: 'جمالك الطبيعي، بلمسةٍ أدق.',
    text: 'جراحات تجميل الوجه والجسم والثدي بأحدث التقنيات، في عيادتين بطنطا والتجمع الخامس، واستشارات أونلاين لمرضانا داخل مصر وخارجها.',
    primaryCta: 'احجز استشارتك',
    secondaryCta: 'ابدأ رحلتك مع نور',
  },
  counters: [
    { value: 30, suffix: '+', label: 'إجراء تجميلي', visible: true },
    { value: 6, label: 'تخصصات', visible: true },
    { value: 3, label: 'عيادات وكشف أونلاين', visible: true },
    { value: 2, label: 'مستشفيات شريكة', visible: true },
  ],
  headings: {
    specialties: { eyebrow: 'التخصصات', title: 'ستة تخصصات، وأكثر من ثلاثين إجراءً.', linkLabel: 'كل العمليات' },
    reels: {
      eyebrow: 'من العيادة',
      title: 'د. محمد يشرح، في دقيقة.',
      text: 'ريلز قصيرة عن كل عملية: مين يناسبه، والتعافي بياخد قد إيه. الفيديو بيتحمل لما تضغط عليه بس.',
    },
    results: { eyebrow: 'النتائج', title: 'نتائج حقيقية، بخصوصية كاملة.' },
    branches: { eyebrow: 'الفروع والمواعيد', title: 'أقرب إليك، أينما كنت.' },
  },
  doctor: {
    name: 'د. محمد الغزالي',
    role: 'استشاري جراحات التجميل',
    eyebrow: 'عن الدكتور',
    title: 'نتيجة تشبهك، ولا تشبه حد غيرك.',
    text: 'د. محمد الغزالي، مدرس واستشاري جراحات التجميل بكلية الطب. بيستقبل مرضاه في طنطا والتجمع الخامس، والعمليات بتتعمل في مستشفى ابن سينا بطنطا ومستشفى شفا بالتجمع الخامس.',
    facts: [
      { label: 'العيادات', value: 'طنطا · التجمع الخامس' },
      { label: 'المستشفيات', value: 'ابن سينا · شفا' },
      { label: 'الاستشارات', value: 'في العيادة وأونلاين' },
    ],
  },
  vip: {
    enabled: true,
    title: 'جاي من بره مصر؟ باقة VIP من المطار للمطار.',
    text: 'العملية والمستشفى والإقامة والسائق والتمريض الخاص والمتابعة، في باقة واحدة. الباقة مش شاملة تذاكر الطيران.',
    ctaLabel: 'استشارة مجانية بالصور',
    whatsappMessage: 'Hello, I am interested in the VIP package',
  },
  sections: (['hero', 'counters', 'specialties', 'reels', 'results', 'doctor', 'branches', 'faq'] as const).map((section) => ({
    section,
    visible: section !== 'faq',
  })),
  dial: { sound: true, haptics: true },
  resultsGateText: 'صور قبل وبعد لحالات حقيقية، منشورة بموافقة مكتوبة من أصحابها. ممكن يكون فيها صور لمناطق من الجسم بعد العملية.',
  footerQuestion: 'عندك سؤال قبل ما تحجز؟',
  footerText: 'اسأل نور عن العمليات والمواعيد والفروع في أي وقت، أو كلم فريق العيادة على واتساب.',
}

const BRANCHES = {
  tanta: {
    name: 'طنطا',
    term: 'Tanta',
    place: 'شارع الاستاد، أمام شارع 306',
    address: 'شارع الاستاد، أمام شارع 306، أعلى بيت الأسماك',
    mapUrl: 'https://maps.app.goo.gl/E5x9D1LdvD575Wd58',
  },
  tagamoa: {
    name: 'التجمع الخامس',
    term: 'New Cairo',
    place: 'CMC Clinics، شارع التسعين',
    address: 'مجمع CMC Clinics، شارع التسعين الشمالي، بجوار كايرو فيستيفال',
    mapUrl: 'https://maps.app.goo.gl/S5GVkuHE6aPAvMk68',
  },
  online: {
    name: 'أونلاين',
    term: 'Online',
    place: 'Zoom · Telegram · Meet',
    address: 'كشف بالفيديو مع الدكتور من أي مكان في العالم.',
  },
}

const NOOR = {
  greeting: 'أهلاً بيك، أنا نور. أقدر أساعدك تختار العملية المناسبة، أو أقولك المواعيد، أو أحجزلك كشف. تحب نبدأ بإيه؟',
  consentText: [
    'نور بترد من بيانات العيادة (المواعيد والفروع وسعر الكشف)، وردودها مش تشخيص طبي. التشخيص بيكون في الكشف مع الدكتور.',
    'المحادثة بتفضل على جهازك ومش بتتبعت لحد. لو حابب تكمّل مع فريق العيادة، نور هتحولك لواتساب.',
    'متبعتش صور في الشات. لو محتاج استشارة بالصور، نور هتحولك لواتساب العيادة.',
  ].join('\n'),
  suggestedQuestions: ['إيه العملية المناسبة ليا؟', 'المواعيد والفروع', 'سعر الكشف', 'احجز كشف'].map((question) => ({ question })),
}

async function seedSpecialties(payload: Payload, req: PayloadRequest): Promise<Map<string, number>> {
  const ids = new Map<string, number>()
  const existing = await payload.count({ collection: 'procedure-categories', req, overrideAccess: true })
  if (existing.totalDocs > 0) return ids

  for (const specialty of SPECIALTIES) {
    const category = await payload.create({
      collection: 'procedure-categories',
      data: { name: specialty.name, term: specialty.term, summary: specialty.summary, _status: 'published' },
      req,
      overrideAccess: true,
    })
    for (const procedure of specialty.procedures) {
      const created = await payload.create({
        collection: 'procedures',
        data: { title: procedure.title, term: procedure.term, slug: procedure.slug, category: category.id, _status: 'published' },
        req,
        overrideAccess: true,
      })
      ids.set(procedure.slug, created.id)
    }
  }
  return ids
}

async function seedReels(payload: Payload, req: PayloadRequest, procedures: Map<string, number>): Promise<void> {
  const existing = await payload.count({ collection: 'reels', req, overrideAccess: true })
  if (existing.totalDocs > 0) return
  for (const reel of REELS) {
    await payload.create({
      collection: 'reels',
      data: {
        title: reel.title,
        shortTitle: reel.shortTitle,
        source: 'upload',
        procedure: reel.procedureSlug ? procedures.get(reel.procedureSlug) : undefined,
        _status: 'published',
      },
      req,
      overrideAccess: true,
    })
  }
}

export async function seedSiteContent(payload: Payload, req: PayloadRequest): Promise<void> {
  req.context.seed = true

  const procedures = await seedSpecialties(payload, req)
  await seedReels(payload, req, procedures)

  // The home page may already hold text typed in the dashboard: only the empty parts are filled.
  const home = await payload.findGlobal({ slug: 'home', req, overrideAccess: true, depth: 0 })
  const missing = {
    ...(!home.hero?.title && { hero: HOME.hero }),
    ...(!home.counters?.length && { counters: HOME.counters }),
    ...(!home.headings?.specialties?.title && { headings: HOME.headings }),
    ...(!home.doctor?.name && { doctor: HOME.doctor }),
    ...(!home.vip?.title && { vip: HOME.vip }),
    ...(!home.sections?.length && { sections: HOME.sections }),
    ...(!home.resultsGateText && { resultsGateText: HOME.resultsGateText }),
    ...(!home.footerText && { footerText: HOME.footerText }),
  }
  if (Object.keys(missing).length > 0) {
    await payload.updateGlobal({ slug: 'home', data: { ...missing, _status: 'published' }, req, overrideAccess: true })
  }

  const settings = await payload.findGlobal({ slug: 'site-settings', req, overrideAccess: true, depth: 0 })
  if (!settings.tanta?.name) {
    await payload.updateGlobal({ slug: 'site-settings', data: BRANCHES, req, overrideAccess: true })
  }

  const noor = await payload.findGlobal({ slug: 'noor', req, overrideAccess: true, depth: 0 })
  if (!noor.greeting) {
    await payload.updateGlobal({ slug: 'noor', data: NOOR, req, overrideAccess: true })
  }
}

// Runs on start rather than in a migration, so it always writes through the current schema.
// A database with no team yet holds nothing the clinic typed, so it is the only one ever filled.
export async function seedFreshInstall(payload: Payload): Promise<void> {
  const { totalDocs } = await payload.count({ collection: 'users', overrideAccess: true })
  if (totalDocs > 0) return
  await seedSiteContent(payload, await createLocalReq({}, payload))
}
