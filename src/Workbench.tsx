/**
 * dsh-quant-ui — Jane Street 风格量化工作台。
 * 加载 dsh-quant 的 chart/回测数据（JSON 粘贴、文件或内嵌示例），
 * 渲染 K 线、净值曲线、指标选择器与基金模拟卡。
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  LineSeries,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type UTCTimestamp,
  type SeriesMarker,
} from 'lightweight-charts'

// ── dsh-quant demo 数据模型（与 dsh-quant 的 chart 协议一致） ──
interface Candle {
  openTime: number
  open: number
  high: number
  low: number
  close: number
  volume: number
}
interface Overlay {
  name: string
  values: (number | null)[]
}
interface Trade {
  entryIndex: number
  exitIndex: number | null
  exitReason?: string
}
interface FundData {
  initialCapital: number
  initialNav: number
  finalNavNet: number
  finalAum: number
  peakAum: number
  netReturnPct: number
  grossReturnPct: number
  managementFeeTotal: number
  performanceFeeTotal: number
  navNet: number[]
}
export interface DemoData {
  symbol?: string
  interval?: string
  generatedAt?: string
  strategy?: string
  candles: Candle[]
  overlays: Overlay[]
  equity: { name: string; values: number[] }
  trades: Trade[]
  metrics: Record<string, number | null>
  factor?: { ic: number; icir: number; turnover: number }
  fund?: FundData
}

const METRIC_LABELS: Record<string, string> = {
  totalReturnPct: 'Total Return',
  maxDrawdownPct: 'Max Drawdown',
  sharpe: 'Sharpe',
  annualizedVol: 'Ann. Vol',
  calmar: 'Calmar',
  sortino: 'Sortino',
  winRate: 'Win Rate',
  profitFactor: 'Profit Factor',
  avgPeriodReturnPct: 'Avg Period R',
}
const METRIC_FMT: Record<string, (v: number | null) => string> = {
  totalReturnPct: (v) => (v! >= 0 ? '+' : '') + v!.toFixed(2) + '%',
  maxDrawdownPct: (v) => v!.toFixed(2) + '%',
  sharpe: (v) => v!.toFixed(3),
  annualizedVol: (v) => v!.toFixed(2) + '%',
  calmar: (v) => v!.toFixed(3),
  sortino: (v) => v!.toFixed(3),
  winRate: (v) => v!.toFixed(1) + '%',
  profitFactor: (v) => (v === null ? '∞' : v.toFixed(3)),
  avgPeriodReturnPct: (v) => (v! >= 0 ? '+' : '') + v!.toFixed(3) + '%',
}
const REQUIRED = ['totalReturnPct', 'maxDrawdownPct', 'sharpe']

function Card({ label, value, tone }: { label: string; value: string; tone?: 'pos' | 'neg' }) {
  return (
    <div className={'card' + (tone === 'pos' ? ' pos' : tone === 'neg' ? ' neg' : '')}>
      <div className="card-label">{label}</div>
      <div className="card-value">{value}</div>
    </div>
  )
}

function useChart(
  containerRef: React.RefObject<HTMLDivElement>,
  data: DemoData | null,
  kind: 'candles' | 'equity' | 'nav' | 'preview',
  dark: boolean,
  range = 0,
) {
  const chartRef = useRef<IChartApi | null>(null)
  useEffect(() => {
    const el = containerRef.current
    if (!el || !data || !data.candles.length) return
    if (chartRef.current) {
      chartRef.current.remove()
      chartRef.current = null
    }
    const chart = createChart(el, {
      layout: {
        background: { type: ColorType.Solid, color: dark ? '#191f28' : '#ffffff' },
        textColor: dark ? '#acb6c7' : '#657080',
        fontFamily: 'SF Mono, Menlo, monospace',
        fontSize: 11,
      },
      grid: {
        vertLines: { color: dark ? '#2a323d' : '#edf0f3' },
        horzLines: { color: dark ? '#2a323d' : '#edf0f3' },
      },
      autoSize: true,
      rightPriceScale: { borderVisible: false },
      timeScale: { borderVisible: false, lockVisibleTimeRangeOnResize: true },
    })
    chartRef.current = chart
    const time = (i: number) => (data.candles[i].openTime / 1000) as UTCTimestamp
    if (kind === 'candles' || kind === 'preview') {
      const s = chart.addSeries(CandlestickSeries, {
        upColor: '#0b9b83',
        downColor: '#e05452',
        wickUpColor: '#0b9b83',
        wickDownColor: '#e05452',
        borderVisible: false,
      })
      s.setData(
        data.candles.map((c, i) => ({
          time: time(i),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        })),
      )
      const palette = ['#ff6a00', '#2563eb', '#7c3aed']
      data.overlays.forEach((o, i) => {
        const line = chart.addSeries(LineSeries, {
          color: palette[i % 3],
          lineWidth: 1,
          priceLineVisible: false,
        })
        line.setData(o.values.flatMap((v, idx) => (v === null ? [] : [{ time: time(idx), value: v }])))
      })
      const markers = data.trades.flatMap((t) => {
        const m: SeriesMarker<UTCTimestamp>[] = [
          { time: time(t.entryIndex), position: 'belowBar', color: '#0b9b83', shape: 'arrowUp', text: 'B' },
        ]
        if (t.exitIndex !== null)
          m.push({
            time: time(t.exitIndex),
            position: 'aboveBar',
            color: '#e05452',
            shape: 'arrowDown',
            text: 'S',
          })
        return m
      })
      if (kind === 'candles')
        createSeriesMarkers(
          s,
          markers.sort((a, b) => a.time - b.time),
        )
    } else if (kind === 'equity') {
      const area = chart.addSeries(AreaSeries, {
        lineColor: '#ff6a00',
        topColor: 'rgba(255,106,0,0.18)',
        bottomColor: 'rgba(255,106,0,0.02)',
        lineWidth: 2,
      })
      area.setData(data.equity.values.map((v, i) => ({ time: time(i), value: v })))
    } else if (kind === 'nav' && data.fund) {
      const net = chart.addSeries(LineSeries, {
        color: dark ? '#fafafa' : '#1a1a1a',
        lineWidth: 2,
        priceLineVisible: false,
      })
      net.setData(data.fund.navNet.map((v, i) => ({ time: time(i), value: v })))
      const gross = chart.addSeries(LineSeries, { color: '#b9b9b2', lineWidth: 1, priceLineVisible: false })
      gross.setData(data.equity.values.map((v, i) => ({ time: time(i), value: v })))
    }
    if (range && data.candles.length > range)
      chart
        .timeScale()
        .setVisibleLogicalRange({ from: data.candles.length - range, to: data.candles.length - 1 })
    else chart.timeScale().fitContent()
    return () => {
      chartRef.current?.remove()
      chartRef.current = null
    }
  }, [containerRef, data, kind, dark, range])
}

function parseData(text: string): DemoData {
  const data = JSON.parse(text) as DemoData
  if (!data || !Array.isArray(data.candles) || !data.equity) throw Error('Missing candles or equity.')
  const n = data.candles.length
  const series = (v: unknown, nullable = false) =>
    Array.isArray(v) && v.length <= n && v.every((x) => Number.isFinite(x) || (nullable && x === null))
  const index = (v: number) => Number.isInteger(v) && v >= 0 && v < n
  data.trades ??= []
  data.overlays ??= []
  data.metrics ??= {}
  const fund = data.fund
  if (
    !data.candles.every(
      (c, i) =>
        [c.openTime, c.open, c.high, c.low, c.close].every(Number.isFinite) &&
        Math.abs(c.openTime) < 8.64e15 &&
        (!i || c.openTime > data.candles[i - 1].openTime),
    ) ||
    !series(data.equity.values) ||
    !data.overlays.every((o) => series(o.values, true) && typeof o.name === 'string') ||
    !data.trades.every((t) => index(t.entryIndex) && (t.exitIndex === null || index(t.exitIndex))) ||
    !Object.keys(METRIC_LABELS).every((k) => data.metrics[k] == null || Number.isFinite(data.metrics[k])) ||
    ![data.strategy, data.symbol, data.interval, data.generatedAt].every(
      (v) => v == null || typeof v === 'string',
    ) ||
    (data.factor && ![data.factor.ic, data.factor.icir, data.factor.turnover].every(Number.isFinite)) ||
    (fund &&
      (!series(fund.navNet) ||
        ![
          fund.initialCapital,
          fund.finalNavNet,
          fund.finalAum,
          fund.peakAum,
          fund.netReturnPct,
          fund.managementFeeTotal,
          fund.performanceFeeTotal,
        ].every(Number.isFinite)))
  )
    throw Error('Check timestamps, series lengths, numeric values and trade indices.')
  return data
}

export function useChartData() {
  const [data, setData] = useState<DemoData | null>(null)
  const [source, setSource] = useState('Loading sample…')
  const [error, setError] = useState('')
  const imported = useRef(false)
  const load = useCallback((text: string, name: string) => {
    try {
      const next = parseData(text)
      imported.current = true
      setData(next)
      setSource(name)
      setError('')
    } catch (e) {
      setError('Invalid chart JSON · ' + String(e))
    }
  }, [])
  useEffect(() => {
    let live = true
    fetch('./sample.json')
      .then((r) => r.text())
      .then((text) => {
        if (live && !imported.current) load(text, 'Demo · sample.json')
      })
      .catch(() => {
        if (live && !imported.current) setError('Sample unavailable. Load JSON to begin.')
      })
    return () => {
      live = false
    }
  }, [load])
  return { data, source, error, load, setError }
}
type ChartProps = { model: ReturnType<typeof useChartData>; dark: boolean }
export function Snapshot({ model, dark }: { model: ChartProps['model']; dark: boolean }) {
  const { data, source } = model
  const ref = useRef<HTMLDivElement>(null)
  const [range, setRange] = useState(0)
  useChart(ref, data, 'preview', dark, range)
  const last = data?.candles.at(-1)?.close,
    prev = data?.candles.at(-2)?.close
  const change = prev && last !== undefined ? (last / prev - 1) * 100 : null
  return (
    <>
      <div className="quote row">
        <strong>{data?.symbol || 'Price'}</strong>
        <span className="tag">{data?.interval ?? '—'}</span>
        <span className="price">
          {last?.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 5 })}
        </span>
        {change != null && (
          <span className={change < 0 ? 'negative' : 'positive'}>
            {change >= 0 ? '+' : ''}
            {change.toFixed(2)}%
          </span>
        )}
        <div className="switch right">
          {[14, 30, 60, 0].map((n) => (
            <button key={n} aria-pressed={range === n} onClick={() => setRange(n)}>
              {n || 'All'}
              {n ? (data?.interval === '1d' ? 'D' : ' bars') : ''}
            </button>
          ))}
        </div>
      </div>
      {data?.candles.length ? (
        <div ref={ref} className="snapshot" />
      ) : (
        <p className="notice">{model.error || (!data ? source : 'No candles')}</p>
      )}
      <div className="row legend">
        {data?.overlays.map((o, i) => (
          <span key={i}>
            <i style={{ background: ['#ff6a00', '#2563eb', '#7c3aed'][i % 3] }} />
            {o.name}
          </span>
        ))}
        <small className="right">
          {source} · {data?.generatedAt?.slice(0, 10)}
        </small>
      </div>
    </>
  )
}
export default function Workbench({ model, dark, visible }: ChartProps & { visible: boolean }) {
  const [text, setText] = useState('')
  const { data, source, load, error, setError } = model
  const [shown, setShown] = useState<Set<string>>(new Set(REQUIRED))
  const [whale, setWhale] = useState(false) // 🐋 彩蛋：点击标题 3 次 → 鲸鱼游过
  const clicks = useRef(0)
  const candlesRef = useRef<HTMLDivElement>(null)
  const equityRef = useRef<HTMLDivElement>(null)
  const navRef = useRef<HTMLDivElement>(null)

  // A hidden tab has zero width. Fit the series only after the pane has a layout.
  const visibleData = visible ? data : null
  useChart(candlesRef, visibleData, 'candles', dark)
  useChart(equityRef, visibleData, 'equity', dark)
  useChart(navRef, visibleData, 'nav', dark)

  const toggle = (k: string) => {
    setShown((prev) => {
      const next = new Set(prev)
      if (next.has(k)) next.delete(k)
      else next.add(k)
      return next
    })
  }

  const fund = data?.fund
  const fmtFund = (v: number) => (v / 1e8).toFixed(3) + ' 亿'

  return (
    <div className="wrap">
      {whale && <div className="whale">🐋</div>}
      <header>
        <h1
          style={{ cursor: 'default', display: 'flex', alignItems: 'center', gap: 10 }}
          onClick={() => {
            clicks.current += 1
            if (clicks.current >= 3) {
              clicks.current = 0
              setWhale(true)
              setTimeout(() => setWhale(false), 5000)
            }
          }}
        >
          <img src="./whale.svg" alt="whale" style={{ width: 44, height: 33, verticalAlign: 'middle' }} />
          Chart Workbench
        </h1>
        <div className="sub">
          {source} ·{' '}
          {data
            ? `${data.symbol ?? ''} ${data.interval ?? ''} · ${data.generatedAt?.slice(0, 10) ?? ''}`
            : 'paste dsh-quant data →'}
        </div>
      </header>

      <div className="section-title">
        Data Input{' '}
        <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--muted)' }}>
          (JSON from dsh-quant / ui-demo-data.json)
        </span>
      </div>
      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Paste dsh-quant demo JSON here, then Load…"
        style={{
          width: '100%',
          height: 72,
          fontFamily: 'SF Mono, Menlo, monospace',
          fontSize: 12,
          padding: 8,
          border: '1px solid var(--line)',
          background: 'var(--panel)',
          color: 'var(--ink)',
        }}
      />
      <div style={{ marginTop: 8, display: 'flex', gap: 8 }}>
        <button onClick={() => load(text, 'Pasted JSON')} style={btn}>
          Load JSON
        </button>
        <label style={{ ...btn, cursor: 'pointer' }}>
          Load file
          <input
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={async (e) => {
              const f = e.target.files?.[0]
              if (!f) return
              e.target.value = ''
              try {
                load(await f.text(), f.name)
              } catch {
                setError('Cannot read file.')
              }
            }}
          />
        </label>
      </div>

      {error && <p role="alert">{error}</p>}
      {data?.strategy && (
        <>
          <div className="section-title">Strategy</div>
          <p className="strategy">{data.strategy}</p>
        </>
      )}

      {fund && (
        <>
          <div className="section-title">
            Quant Fund{' '}
            <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--muted)' }}>
              (1 亿起步 · NAV 1.00)
            </span>
          </div>
          <div className="cards">
            <Card label="Initial Capital" value={(fund.initialCapital / 1e8).toFixed(2) + ' 亿'} />
            <Card
              label="Final NAV (net)"
              value={fund.finalNavNet.toFixed(4)}
              tone={fund.finalNavNet >= 1 ? 'pos' : 'neg'}
            />
            <Card label="Final AUM" value={fmtFund(fund.finalAum)} />
            <Card label="Peak AUM" value={fmtFund(fund.peakAum)} />
            {fund.peakAum >= fund.initialCapital * 1.5 && (
              <div className="card" style={{ borderColor: '#ff6a00', background: 'var(--tint)' }}>
                <div className="card-label">Status</div>
                <div className="card-value" style={{ fontSize: 18 }}>
                  🐋 WHALE MODE
                </div>
              </div>
            )}
            <Card
              label="Net Return"
              value={(fund.netReturnPct >= 0 ? '+' : '') + fund.netReturnPct.toFixed(2) + '%'}
              tone={fund.netReturnPct >= 0 ? 'pos' : 'neg'}
            />
            <Card label="Mgmt Fee" value={(fund.managementFeeTotal / 1e4).toFixed(1) + ' 万'} />
            <Card label="Perf Fee" value={(fund.performanceFeeTotal / 1e4).toFixed(1) + ' 万'} />
          </div>
        </>
      )}

      {data?.metrics && (
        <>
          <div className="section-title">
            Performance{' '}
            <span style={{ textTransform: 'none', letterSpacing: 0, color: 'var(--muted)' }}>
              (● required)
            </span>
          </div>
          <div className="cards">
            {Object.keys(METRIC_LABELS)
              .filter((k) => shown.has(k))
              .map((k) => {
                const v = data.metrics[k]
                const tone =
                  k === 'totalReturnPct' || k === 'avgPeriodReturnPct' ? (v! >= 0 ? 'pos' : 'neg') : undefined
                return (
                  <Card
                    key={k}
                    label={METRIC_LABELS[k] + (REQUIRED.includes(k) ? ' ●' : '')}
                    value={v == null && !(v === null && k === 'profitFactor') ? '—' : METRIC_FMT[k](v)}
                    tone={tone}
                  />
                )
              })}
            {data.factor &&
              (['ic', 'icir', 'turnover'] as const)
                .filter((k) => shown.has(k))
                .map((k) => <Card key={k} label={'Factor ' + k} value={data.factor![k].toFixed(4)} />)}
          </div>
          <div className="section-title">Optional Metrics — select</div>
          <div className="selector">
            {Object.keys(METRIC_LABELS)
              .filter((k) => !REQUIRED.includes(k))
              .map((k) => (
                <label key={k}>
                  <input type="checkbox" checked={shown.has(k)} onChange={() => toggle(k)} />
                  {METRIC_LABELS[k]}
                </label>
              ))}
            {data.factor && (
              <>
                <label>
                  <input type="checkbox" checked={shown.has('ic')} onChange={() => toggle('ic')} />
                  Factor IC
                </label>
                <label>
                  <input type="checkbox" checked={shown.has('icir')} onChange={() => toggle('icir')} />
                  Factor ICIR
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={shown.has('turnover')}
                    onChange={() => toggle('turnover')}
                  />
                  Factor Turnover
                </label>
              </>
            )}
          </div>
        </>
      )}

      {data?.candles?.length ? (
        <>
          <div className="section-title">Price & Overlays</div>
          <div className="panel" ref={candlesRef} style={{ height: 360 }} />
          {data.fund && (
            <>
              <div className="section-title">Fund NAV (net) vs Strategy</div>
              <div className="panel" ref={navRef} style={{ height: 240 }} />
            </>
          )}
          <div className="section-title">Equity Curve</div>
          <div className="panel" ref={equityRef} style={{ height: 240 }} />
        </>
      ) : (
        <p className="strategy" style={{ marginTop: 24 }}>
          No data yet — paste JSON or load the ui-demo-data.json from dsh-quant.
        </p>
      )}
    </div>
  )
}

const btn: React.CSSProperties = {
  background: 'var(--panel)',
  color: 'var(--ink)',
  border: '1px solid var(--line)',
  padding: '6px 14px',
  fontSize: 13,
  fontFamily: 'inherit',
}
