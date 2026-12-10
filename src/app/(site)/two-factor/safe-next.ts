// Only paths inside the dashboard, so the page can't be used to bounce someone to another site.
export function safeNext(value: unknown): string {
  return typeof value === 'string' && /^\/admin(\/[^\s\\]*)?(\?[^\s\\]*)?$/.test(value) && !value.startsWith('//') ? value : '/admin'
}
