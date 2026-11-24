const WIDTH = 120
const HEIGHT = 34

function sparkPath(series: number[]) {
  const max = Math.max(...series, 1)
  const step = WIDTH / Math.max(series.length - 1, 1)
  const points = series.map((value, index) => [index * step, HEIGHT - 3 - (value / max) * (HEIGHT - 6)] as const)
  const line = points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ')
  return {
    line,
    area: `${line} L${WIDTH} ${HEIGHT} L0 ${HEIGHT} Z`,
    last: points.at(-1) ?? [0, HEIGHT],
  }
}

// Values run oldest to newest; the chart is mirrored so time reads right to left with the page.
function Spark({ series }: { series: number[] }) {
  const { line, area, last } = sparkPath(series)
  return (
    <svg className="gz-spark" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
      <g transform={`translate(${WIDTH} 0) scale(-1 1)`}>
        <path className="gz-spark__area" d={area} />
        <path className="gz-spark__line" d={line} vectorEffect="non-scaling-stroke" />
        <circle className="gz-spark__dot" cx={last[0]} cy={last[1]} r={2.5} />
      </g>
    </svg>
  )
}

type Props = {
  label: string
  value: number | string
  note?: string
  tone?: 'ok' | 'warn'
  series?: number[]
  href?: string
}

export function Kpi({ label, value, note, tone, series, href }: Props) {
  const body = (
    <>
      <small>{label}</small>
      <strong className="gz-num">{value}</strong>
      {note && (
        <span className="gz-kpi__note" data-tone={tone}>
          {note}
        </span>
      )}
      {series && series.length > 1 && <Spark series={series} />}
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
