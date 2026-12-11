// Payload reads "1.json" or "1.0" as document 1, which slips past rules written for paths; real ids are plain digits.
// Upload file names (/api/media/file/before.webp) are the one place a segment may carry a dot.
export function hasMalformedId(slug: readonly string[]): boolean {
  if (slug[1] === 'file') return false
  return slug.some((segment) => /^\d/.test(segment) && !/^\d+$/.test(segment))
}
