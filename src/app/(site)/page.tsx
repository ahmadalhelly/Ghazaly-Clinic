import { redirect } from 'next/navigation'

// The public site is still the static prototype; until it is ported, the app root opens the dashboard.
export default function Home() {
  redirect('/admin')
}
