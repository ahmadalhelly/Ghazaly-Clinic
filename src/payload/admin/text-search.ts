const HARAKAT = /[ً-ْ]/g

export function normalizeText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x660))
    .replace(HARAKAT, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
}

// Phones arrive as +20 10…, 0020 10…, 010… or 10…, so only the local digits are compared.
const localDigits = (text: string) =>
  normalizeText(text)
    .replace(/\D/g, '')
    .replace(/^(00)?20/, '')
    .replace(/^0/, '')

export function matchesClient(term: string, name: string, phone?: string | null): boolean {
  const wanted = normalizeText(term)
  if (!wanted) return true
  if (normalizeText(name).includes(wanted)) return true
  const digits = localDigits(term)
  return Boolean(phone) && digits.length >= 3 && localDigits(phone ?? '').includes(digits)
}
