export type DeviceKind = 'desktop' | 'mobile' | 'tablet' | 'bot'

export type AgentSummary = { device: DeviceKind; browser: string; os: string }

const BROWSERS: [RegExp, string][] = [
  [/Edg\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/SamsungBrowser\//, 'Samsung Internet'],
  [/Firefox\//, 'Firefox'],
  [/Chrome\//, 'Chrome'],
  [/Safari\//, 'Safari'],
]

const SYSTEMS: [RegExp, string][] = [
  [/Android/, 'Android'],
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
]

const pick = (agent: string, table: [RegExp, string][]) => table.find(([pattern]) => pattern.test(agent))?.[1] ?? 'غير معروف'

export function summarizeAgent(agent: string): AgentSummary {
  const device: DeviceKind = /bot|crawl|spider|curl|wget|python|headless/i.test(agent)
    ? 'bot'
    : /iPad|Tablet/i.test(agent) || (/Android/.test(agent) && !/Mobile/.test(agent))
      ? 'tablet'
      : /Mobi|iPhone|Android/i.test(agent)
        ? 'mobile'
        : 'desktop'
  return { device, browser: pick(agent, BROWSERS), os: pick(agent, SYSTEMS) }
}
