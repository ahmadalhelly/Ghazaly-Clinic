import type { ReactNode } from 'react'

const PATHS = {
  arrow: <path d="M19 12H5M11 6l-6 6 6 6" />,
  arrowNext: <path d="M5 12h14M13 6l6 6-6 6" />,
  arrowUp: <path d="M12 19V5M6 11l6-6 6 6" />,
  arrowDown: <path d="M12 5v14M6 13l6 6 6-6" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  moon: <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />,
  sun: (
    <>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </>
  ),
  soundOn: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  soundOff: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M16 9.5l5 5M21 9.5l-5 5" />
    </>
  ),
  expand: <path d="M14 5h5v5M10 19H5v-5M19 5l-6 6M5 19l6-6" />,
  swap: <path d="M9 7l-5 5 5 5M15 7l5 5-5 5" />,
  eyeOff: (
    <>
      <path d="M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 9.5 6 9.5 6a17 17 0 0 1-2.9 3.6M6.4 7.5A17 17 0 0 0 2.5 12s3.5 6 9.5 6a9.6 9.6 0 0 0 4.1-.9" />
      <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  video: (
    <>
      <rect x="3" y="5.5" width="13" height="13" rx="3" />
      <path d="m16 10.5 5-3v9l-5-3" />
    </>
  ),
  camera: (
    <>
      <rect x="3" y="6.5" width="12" height="11" rx="3" />
      <path d="M15 10.5l5.5-3v9l-5.5-3z" />
    </>
  ),
  phone: <path d="M5.2 4h3.2l1.6 4-2 1.3a11 11 0 0 0 6.7 6.7l1.3-2 4 1.6v3.2a1.6 1.6 0 0 1-1.7 1.6A16.5 16.5 0 0 1 3.6 5.7 1.6 1.6 0 0 1 5.2 4z" />,
  whatsapp: (
    <>
      <path d="M3.5 20.5l1.4-4.2A8.4 8.4 0 1 1 8 19.3z" />
      <path d="M9.2 8.4c0 3.4 3 6.4 6.4 6.4l.9-1.5-1.9-.9-.9.7a4.6 4.6 0 0 1-2.8-2.8l.7-.9-.9-1.9z" />
    </>
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r=".9" fill="currentColor" stroke="none" />
    </>
  ),
  tiktok: (
    <>
      <path d="M14 3.5v11a3.6 3.6 0 1 1-3.6-3.6" />
      <path d="M14 3.5c.4 2.7 2.3 4.6 5 4.9" />
    </>
  ),
  youtube: (
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="4" />
      <path d="M10 9.3v5.4l4.6-2.7z" fill="currentColor" />
    </>
  ),
  home: <path d="M4 10.5 12 4l8 6.5V20h-5v-6H9v6H4z" />,
  grid: (
    <>
      <rect x="4" y="4" width="7" height="7" rx="2" />
      <rect x="13" y="4" width="7" height="7" rx="2" />
      <rect x="4" y="13" width="7" height="7" rx="2" />
      <rect x="13" y="13" width="7" height="7" rx="2" />
    </>
  ),
  panel: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="M14.5 4.5v15M7 9h4M7 12.5h4M7 16h2" />
    </>
  ),
  calendarPlus: (
    <>
      <rect x="4" y="5" width="16" height="15" rx="3" />
      <path d="M8 3v4M16 3v4M4 10h16M12 13v4M10 15h4" />
    </>
  ),
  star: <path d="M12 3.5l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.4l-5.1 2.7 1-5.6-4.1-4 5.7-.8z" />,
  pin: (
    <>
      <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z" />
      <circle cx="12" cy="10" r="2.4" />
    </>
  ),
} satisfies Record<string, ReactNode>

const FILLED = {
  play: <path d="M8 5.5v13l11-6.5z" />,
  facebook: <path d="M13.6 21v-7.3h2.5l.4-3h-2.9V8.9c0-.9.3-1.4 1.5-1.4h1.5V4.8a20 20 0 0 0-2.2-.1c-2.2 0-3.7 1.3-3.7 3.8v2.2H8.2v3h2.5V21z" />,
} satisfies Record<string, ReactNode>

export type IconName = keyof typeof PATHS | keyof typeof FILLED

type Props = { name: IconName; size?: number; stroke?: number; className?: string }

export function Icon({ name, size = 18, stroke = 1.5, className }: Props) {
  const filled = name in FILLED
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {filled ? FILLED[name as keyof typeof FILLED] : PATHS[name as keyof typeof PATHS]}
    </svg>
  )
}
