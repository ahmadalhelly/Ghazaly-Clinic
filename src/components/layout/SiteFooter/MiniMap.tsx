import type { BranchId } from '@/domain/branch'

import styles from './SiteFooter.module.css'

// A drawn hint of each neighbourhood, not a real map: the card links to Google Maps for that.
const STREETS: Partial<Record<BranchId, { area: { kind: 'water' | 'park'; d: string }; main: string; roads: string; lanes: string }>> = {
  tanta: {
    area: { kind: 'water', d: 'M-10 92 C60 70 110 118 250 84 L250 130 L-10 130Z' },
    main: 'M-10 40 L250 58',
    roads: 'M70 -10 L92 130M150 -10 L138 130M-10 18 L250 8M200 -10 L230 130M20 130 L40 -10',
    lanes: 'M-10 70 L250 76M110 -10 L118 130M180 30 L250 34M0 104 L120 96',
  },
  tagamoa: {
    area: { kind: 'park', d: 'M150 70 h60 v34 h-60z' },
    main: 'M-10 62 C80 50 160 48 250 40',
    roads: 'M60 -10 L60 130M120 -10 L124 130M190 -10 L180 130M-10 22 L250 18M-10 100 L250 108',
    lanes: 'M90 -10 L92 130M150 -10 L152 130M-10 82 L120 80M30 -10 L28 130',
  },
}

export function MiniMap({ branch }: { branch: BranchId }) {
  const streets = STREETS[branch]
  if (!streets) return null
  return (
    <svg className={styles.map} aria-hidden="true" viewBox="0 0 240 120" preserveAspectRatio="xMidYMid slice">
      <path className={styles[streets.area.kind]} d={streets.area.d} />
      <path className={`${styles.road} ${styles.main}`} d={streets.main} />
      <path className={styles.road} d={streets.roads} />
      <path className={`${styles.road} ${styles.thin}`} d={streets.lanes} />
    </svg>
  )
}
