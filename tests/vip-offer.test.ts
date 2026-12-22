import { describe, expect, it } from 'vitest'

import { toVipOffer } from '@/features/branches/vip-offer'

describe('VIP offer', () => {
  it('shows only when it is on and has a title', () => {
    expect(toVipOffer({ vip: { enabled: false, title: 'باقة' } }, '+201000000000')).toBeNull()
    expect(toVipOffer({ vip: { enabled: true } }, '+201000000000')).toBeNull()
  })

  it('opens WhatsApp with the ready message encoded', () => {
    const offer = toVipOffer({ vip: { enabled: true, title: 'باقة', whatsappMessage: 'a&b' } }, '+20 100 000 0000')
    expect(offer?.href).toBe('https://wa.me/201000000000?text=a%26b')
  })
})
