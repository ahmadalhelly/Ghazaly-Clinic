export const CHANNELS = ['googleAds', 'metaAds', 'tiktokAds', 'organicSearch', 'social', 'whatsapp', 'email', 'referral', 'direct'] as const
export type Channel = (typeof CHANNELS)[number]

export const CHANNEL_LABEL: Record<Channel, string> = {
  googleAds: 'إعلانات جوجل',
  metaAds: 'إعلانات فيسبوك وإنستجرام',
  tiktokAds: 'إعلانات تيك توك',
  organicSearch: 'بحث جوجل',
  social: 'السوشيال',
  whatsapp: 'واتساب',
  email: 'الإيميل',
  referral: 'مواقع تانية',
  direct: 'مباشر',
}

export const VISIT_KINDS = ['page', 'specialty', 'bookingOpen', 'booking'] as const
export type VisitKind = (typeof VISIT_KINDS)[number]

export const DEVICES = ['mobile', 'tablet', 'desktop'] as const
export type Device = (typeof DEVICES)[number]

export const DEVICE_LABEL: Record<Device, string> = { mobile: 'موبايل', tablet: 'تابلت', desktop: 'كمبيوتر' }

export const AD_CLICKS = ['google', 'meta', 'tiktok'] as const
export type AdClick = (typeof AD_CLICKS)[number]
