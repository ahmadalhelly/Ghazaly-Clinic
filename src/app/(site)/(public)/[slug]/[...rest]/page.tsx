import { notFound } from 'next/navigation'

// Deeper paths have no pages of their own; this sends them to the site's 404 instead of Next's bare default.
export default function DeepPath() {
  notFound()
}
