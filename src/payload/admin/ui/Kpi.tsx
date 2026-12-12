const WIDTH = 160
const HEIGHT = 34
const FLAT = [3, 3, 3, 3, 3, 3, 3]

function sparkPath(series: number[]) {
  const min = Math.min(...series)
  const span = Math.max(...series) - min || 1
  const step = WIDTH / Math.max(series.length - 1, 1)
  const points = series.map((value, index) => [index * step, HEIGHT - 4 - ((value - min) / span) * (HEIGHT - 8)] as const)
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  return { line, area: `${line}L${WIDTH} ${HEIGHT}L0 ${HEIGHT}Z`, last: points.at(-1) ?? [WIDTH, HEIGHT / 2] }
}

// Series run oldest to newest; the drawing is mirrored so time reads right to left with the page.
export function Spark({ series }: { series: number[] | null }) {
  const empty = !series || series.length < 2
  const { line, area, last } = sparkPath(empty ? FLAT : series)
  return (
    <svg className="gz-spark" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true" data-empty={empty || undefined}>
      <g transform={`translate(${WIDTH} 0) scale(-1 1)`}>
        <path d={empty ? '' : area} />
        <path d={line} vectorEffect="non-scaling-stroke" />
        {!empty && <circle cx={last[0]} cy={last[1]} r={2.6} />}
      </g>
    </svg>
  )
}

type Props = {
  label: string
  value: string | null
  delta?: { text: string; tone?: 'up' | 'down' }
  note?: string
  series?: number[] | null
  href?: string
  text?: boolean
}

export function Kpi({ label, value, delta, note, series = null, href, text }: Props) {
  const body = (
    <>
      <small>{label}</small>
      <strong
        className={text ? undefined : 'gz-num'}
        data-empty={value === null || undefined}
        data-text={text || undefined}
        title={value ?? undefined}
      >
        <bdi>{value ?? '—'}</bdi>
      </strong>
      {delta ? (
        <span className="gz-delta gz-num" data-tone={delta.tone}>
          {delta.text}
        </span>
      ) : (
        note && <span className="gz-delta">{note}</span>
      )}
      <Spark series={series} />
    </>
  )
  return href ? (
    <a className="gz-glass gz-kpi" href={href}>
      {body}
    </a>
  ) : (
    <div className="gz-glass gz-kpi">{body}</div>
  )
}
