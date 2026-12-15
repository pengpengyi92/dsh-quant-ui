import { checkPanels, type Bar, type Panels } from './core/research-contract.ts'
import { factorEvaluate, factorNeutralize } from './core/dsh-alpha/factor.ts'
import { factorCorrelation } from './core/dsh-ml/factor-corr.ts'
import { equityMetrics } from './core/dsh-ml/metrics.ts'
import { riskMetrics } from './core/dsh-risk/risk.ts'
import { fundSimulate } from './core/dsh-execution/fund.ts'
import { quality, date, type Dataset } from './data.ts'
import { scenarios } from './models.ts'

export const defaults = {
  lookback: 20,
  trend: 80,
  value: 0,
  neutral: false,
  weight: 90,
  rebalance: 5,
  capital: 100000,
  fee: 5,
  slippage: 3,
  management: 2,
  carry: 20,
  rate: 4,
  shock: 100,
}
export type Config = typeof defaults
export const bounds: Record<Exclude<keyof Config, 'neutral'>, number[]> = {
  lookback: [5, 60],
  trend: [0, 100],
  value: [0, 100],
  weight: [0, 100],
  rebalance: [1, 30],
  capital: [100, 1e9],
  fee: [0, 200],
  slippage: [0, 200],
  management: [0, 10],
  carry: [0, 50],
  rate: [1, 12],
  shock: [1, 500],
}
export function validate(c: unknown): asserts c is Config {
  const x = c as Config
  if (typeof x?.neutral !== 'boolean' || Object.keys(x).length !== Object.keys(defaults).length)
    throw Error('Invalid configuration schema')
  for (const [key, [lo, hi]] of Object.entries(bounds)) {
    const v = x[key as keyof Config]
    if (typeof v !== 'number' || !Number.isInteger(v) || v < lo || v > hi)
      throw Error(key + ' must be an integer in ' + lo + '..' + hi)
  }
  if (x.trend + x.value > 100) throw Error('Trend and value weights exceed 100%')
}

type Fill = {
  index: number
  signal: string
  date: string
  side: 'buy' | 'sell'
  quantity: number
  price: number
  fee: number
  slippage: number
  cash: number
  units: number
}
const sum = (x: number[]) => x.reduce((a, b) => a + b, 0)
const returns = (a: number[]) => a.slice(1).map((x, i) => x / a[i] - 1)

function signals(b: Bar[], c: Config) {
  const trend = b.map((x, i) => (i < c.lookback ? 0 : x.close / b[i - c.lookback].close - 1))
  const reversal = b.map((x, i) => (i < 3 ? 0 : 1 - x.close / b[i - 3].close))
  const value = b.map((x) => (x.earnings ?? 0) / x.close - 0.05)
  const mix = trend.map(
    (x, i) => (x * c.trend + reversal[i] * (100 - c.trend - c.value) + value[i] * c.value) / 100,
  )
  const vol = reversal.map(Math.abs)
  const signal = mix.map((x, i) => {
    if (i < c.lookback) return 0
    if (!c.neutral) return x
    // No full-sample fit: remove exposure to absolute short returns on a trailing window only.
    const start = Math.max(c.lookback, i - 29)
    if (i - start < 5) return 0
    const style = vol.slice(start, i + 1)
    if (Math.max(...style) - Math.min(...style) < 1e-9) return 0
    return factorNeutralize(mix.slice(start, i + 1), { method: 'ols', styleFactors: [style] }).values.at(
      -1,
    )!
  })
  return { signal, trend, reversal, value }
}

function simulate(b: Bar[], signal: number[], c: Config) {
  let cash = c.capital,
    units = 0,
    peak = c.capital
  const fills: Fill[] = [],
    weight: number[] = [],
    drawdown: number[] = [],
    cashPath: number[] = [],
    unitsPath: number[] = []
  const equity = b.map((x, i) => {
    // Target is known at yesterday's close. Orders cross at this open, never this close.
    if (i > c.lookback && (i - c.lookback - 1) % c.rebalance === 0) {
      const target = signal[i - 1] > 0 ? c.weight / 100 : 0
      const price =
        x.open *
        (1 + ((target * (cash + units * x.open) >= units * x.open ? 1 : -1) * c.slippage) / 10000)
      const delta = Math.min(
        (target * (cash + units * x.open)) / x.open - units,
        cash / (price * (1 + c.fee / 10000)),
      )
      if (Math.abs(delta) * price > 1e-8) {
        const fee = (Math.abs(delta) * price * c.fee) / 10000
        cash -= delta * price + fee
        units += delta
        fills.push({
          index: i,
          signal: date(b[i - 1].time),
          date: date(x.time),
          side: delta > 0 ? 'buy' : 'sell',
          quantity: Math.abs(delta),
          price,
          fee,
          slippage: Math.abs(delta * (price - x.open)),
          cash,
          units,
        })
      }
    }
    const nav = cash + units * x.close
    peak = Math.max(peak, nav)
    weight.push((100 * units * x.close) / nav)
    cashPath.push(cash)
    unitsPath.push(units)
    drawdown.push(100 * (nav / peak - 1))
    return nav
  })
  return { equity, weight, drawdown, cashPath, unitsPath, fills }
}

export function run(dataset: Dataset, c: Config) {
  validate(c)
  const b = dataset.bars,
    q = quality(b)
  if (b.length < 100) throw Error('At least 100 daily bars required')
  if (q.gaps) throw Error('Missing daily bars: ' + q.gaps + '; no implicit fill')
  if (c.value && b.some((x) => x.earnings === undefined))
    throw Error('Value requires earnings and availableAt for every bar')
  const { signal, trend, reversal, value } = signals(b, c)
  const { equity, weight, drawdown, cashPath, unitsPath, fills } = simulate(b, signal, c)
  const benchmark = b.map((x) => (x.close / b[0].close) * c.capital)
  const daily = returns(equity),
    market = returns(benchmark)
  const factor = factorEvaluate(signal.slice(c.lookback), [0, ...market].slice(c.lookback), 5, 20, 5)
  const features = [trend, reversal],
    names = ['Trend', 'Reversal']
  if (b.every((x) => x.earnings != null)) {
    features.push(value)
    names.push('Value')
  }
  const corr = factorCorrelation(
    features.map((a) => a.slice(c.lookback)),
    names,
  )
  const metrics = equityMetrics(equity),
    risk = riskMetrics(daily, { benchmarkReturns: market })
  const fund = fundSimulate(equity, {
    initialCapital: c.capital,
    managementFeeRate: c.management / 100,
    performanceFeeRate: c.carry / 100,
  })
  const rolling = equity.map((_, i) =>
    i < 30 ? null : equityMetrics(equity.slice(i - 30, i + 1)).sharpe,
  )
  const bins = Array.from({ length: 11 }, (_, i) => ({
    label: i === 0 ? '< -2%' : i === 10 ? '>= 2.5%' : (i - 5) / 2 + '%',
    n: 0,
  }))
  for (const r of daily) bins[Math.max(0, Math.min(10, Math.floor(r * 200) + 5))].n++
  // Expanding information sets, frozen rule; carry positions over block boundaries.
  const windows = [0.5, 2 / 3, 5 / 6].map((f, j) => {
    const i = Math.floor(b.length * f),
      end = Math.floor(b.length * ((j + 4) / 6)) - 1
    return {
      through: date(b[i - 1].time),
      start: date(b[i].time),
      end: date(b[end].time),
      net: 100 * (equity[end] / equity[i - 1] - 1),
      hold: 100 * (benchmark[end] / benchmark[i - 1] - 1),
    }
  })
  const sweep = [
    ...new Set([Math.max(5, c.lookback - 5), c.lookback, Math.min(60, c.lookback + 5)]),
  ].map((lookback) => {
    const alt = { ...c, lookback }
    return { lookback, ...equityMetrics(simulate(b, signals(b, alt).signal, alt).equity) }
  })
  const stress = [-0.2, -0.1, 0.1, 0.2].map((move) => ({
    move,
    pnl: unitsPath.at(-1)! * b.at(-1)!.close * move,
  }))
  const panels: Panels = {
    version: 'dsh.research/1',
    candles: b,
    series: { equity, benchmark, drawdown, weight, signal, rolling, cashPath, unitsPath },
    markers: fills.map(({ index, side }) => ({ index, side })),
    annotations: [{ index: Math.floor(b.length / 2), text: 'Frozen evaluation starts' }],
    factor: { ic: factor.ic, rankIc: factor.rankIc, icir: factor.icir, turnover: factor.turnover },
    portfolio: { cash: cashPath.at(-1)!, units: unitsPath.at(-1)!, equity: equity.at(-1)! },
    risk: { ...risk },
  }
  checkPanels(panels)
  return {
    panels,
    metrics,
    q,
    factor,
    corr,
    risk,
    fund,
    windows,
    sweep,
    bins,
    stress,
    fills,
    equity,
    benchmark,
    weight,
    drawdown,
    rolling,
    signal,
    fees: sum(fills.map((f) => f.fee)),
    slippage: sum(fills.map((f) => f.slippage)),
    models: scenarios(c.rate, c.shock),
  }
}
export type Result = ReturnType<typeof run>
