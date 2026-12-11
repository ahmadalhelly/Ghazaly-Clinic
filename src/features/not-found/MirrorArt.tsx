export function MirrorArt({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 240 300" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id="lostGlass" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--color-art-c)" stopOpacity="0.9" />
          <stop offset="1" stopColor="var(--color-art-b)" stopOpacity="0.35" />
        </linearGradient>
      </defs>
      <g stroke="var(--color-accent)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" data-draw="">
        <ellipse cx="120" cy="112" rx="78" ry="96" />
        <ellipse cx="120" cy="112" rx="68" ry="86" fill="url(#lostGlass)" />
        <path d="M96 18c8-10 40-10 48 0M108 12c4-6 20-6 24 0" />
        <path d="M120 4v6" />
        <path d="M108 208c0 10 4 16 12 18 8-2 12-8 12-18" />
        <rect x="112" y="226" width="16" height="56" rx="8" />
        <path d="M112 246h16M112 262h16" />
        <circle cx="120" cy="290" r="6" />
      </g>
      <path d="M78 58l26-26M76 84l48-48" stroke="var(--color-on-accent)" strokeOpacity="0.55" strokeWidth="5" strokeLinecap="round" />
      <text x="120" y="132" textAnchor="middle" fill="var(--color-ink-soft)" className="serif" fontSize="54">
        404
      </text>
      <g fill="var(--color-accent)">
        <path d="M206 54l3 9 9 3-9 3-3 9-3-9-9-3 9-3z" />
        <path d="M30 168l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" />
        <path d="M214 180l1.5 4.5 4.5 1.5-4.5 1.5-1.5 4.5-1.5-4.5-4.5-1.5 4.5-1.5z" />
      </g>
    </svg>
  )
}
