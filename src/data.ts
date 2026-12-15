import { checkBars, type Bar } from './core/research-contract.ts'

const day = 86400000
export const date = (t: number) => new Date(t).toISOString().slice(0, 10)
export type Dataset = { name: string; source: 'Synthetic' | 'Local file'; seed?: number; bars: Bar[] }
export const providers = [
  'Synthetic • seeded OHLCV',
  'Local file • CSV / JSON',
  'Cache • summaries only',
  'Live • disconnected',
]
export function demo(name = 'BTC-USD', seed = 170): Dataset {
  let state = seed,
    close = name === 'BTC-USD' ? 42000 : 2300
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  let earnings = close * 0.05
  const bars = Array.from({ length: 365 }, (_, i) => {
    const time = Date.UTC(2025, 0, 1) + day * i
    if (i % 60 === 0) earnings = close * (0.03 + 0.05 * random())
    const open = close
    close =
      open *
      Math.exp(0.0007 + 0.0045 * Math.sin(i / 17) + 0.024 * (random() + random() + random() - 1.5))
    return {
      time,
      open,
      close,
      low: Math.min(open, close) * (1 - 0.006 * random()),
      high: Math.max(open, close) * (1 + 0.006 * random()),
      volume: Math.floor(10000 + 9000 * random()),
      earnings,
      availableAt: time - (i % 60) * day,
    }
  })
  return { name, seed, source: 'Synthetic', bars }
}
export function importDataset(name: string, text: string): Dataset {
  if (text.length > 2000000) throw Error('2 MB maximum')
  let input: unknown
  if (/\.json$/i.test(name)) input = JSON.parse(text)
  else {
    const [first, ...lines] = text.trim().split(/\r?\n/),
      fields = first.split(',').map((k) => k.trim())
    if (
      new Set(fields).size !== fields.length ||
      fields.some(
        (k) =>
          !['time', 'open', 'high', 'low', 'close', 'volume', 'earnings', 'availableAt'].includes(k),
      )
    )
      throw Error('Expected numeric CSV: time,open,high,low,close,volume[,earnings,availableAt]')
    input = lines.map((l, i) => {
      const cells = l.split(',')
      if (cells.length !== fields.length || cells.some((v) => !v.trim()))
        throw Error('Missing cell in row ' + (i + 2))
      return Object.fromEntries(fields.map((field, j) => [field, Number(cells[j])]))
    })
  }
  checkBars(input)
  if (
    input.some((b) =>
      Object.keys(b).some(
        (key) =>
          !['time', 'open', 'high', 'low', 'close', 'volume', 'earnings', 'availableAt'].includes(key),
      ),
    )
  )
    throw Error('Unexpected data column')
  return { name, source: 'Local file', bars: input }
}
export function quality(bars: Bar[]) {
  checkBars(bars)
  if (bars.some((b, i) => b.time % day || (i && b.time - bars[i - 1].time < day)))
    throw Error('Expected daily UTC midnight Unix milliseconds')
  return {
    gaps: (bars.at(-1)!.time - bars[0].time) / day + 1 - bars.length,
    outliers: bars.filter((b, i) => i && Math.abs(b.close / bars[i - 1].close - 1) > 0.2).length,
    undated: bars.filter((b) => b.availableAt == null).length,
  }
}
export async function fingerprint(data: Bar[]) {
  const bytes = new TextEncoder().encode(JSON.stringify(data))
  const hash = await crypto.subtle.digest('SHA-256', bytes)
  return Array.from(new Uint8Array(hash), (b) => b.toString(16).padStart(2, '0')).join('')
}
