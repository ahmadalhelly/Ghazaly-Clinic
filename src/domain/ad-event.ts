export const AD_EVENTS = ['ViewContent', 'InitiateCheckout', 'Schedule', 'Contact', 'Lead'] as const
export type AdEvent = (typeof AD_EVENTS)[number]
