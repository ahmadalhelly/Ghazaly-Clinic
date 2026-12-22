import type { Home } from '@/payload-types'

export type Vip = { title: string; text: string; ctaLabel: string; href: string }

export function toVipOffer(home: Pick<Home, 'vip'>, whatsapp: string): Vip | null {
  const vip = home.vip
  if (!vip?.enabled || !vip.title) return null
  const message = vip.whatsappMessage ? `?text=${encodeURIComponent(vip.whatsappMessage)}` : ''
  return {
    title: vip.title,
    text: vip.text ?? '',
    ctaLabel: vip.ctaLabel ?? 'كلمنا على واتساب',
    href: `https://wa.me/${whatsapp.replace(/\D/g, '')}${message}`,
  }
}
