import { useEffect, useRef, useState } from 'react'
import {
  AreaSeries,
  CandlestickSeries,
  LineSeries,
  ColorType,
  createChart,
  createSeriesMarkers,
  LineStyle,
  CrosshairMode,
  type UTCTimestamp,
} from 'lightweight-charts'
import type { Result } from './engine.ts'
import { date } from './data.ts'
import { Icon } from './icons.tsx'

export const number = (v: number, d = 2) =>
  v.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d })
export const pct = (v: number) => (v > 0 ? '+' : '') + number(v) + '%'
export const kinds = [
  'Equity curve',
  'Drawdown',
  'Rolling Sharpe',
  'Allocation',
  'Fund NAV',
  'Candles',
  'Signal',
  'Rolling IC',
] as const
export type Kind = (typeof kinds)[number]
export function Plot({ r, light, kind }: { r: Result; light: boolean; kind: Kind }) {
  const node = useRef<HTMLDivElement>(null)
  const [range, setRange] = useState(0),
    [wide, setWide] = useState(false),
    [index, hover] = useState<number>()
  const b = r.panels.candles
  const values = {
    'Equity curve': r.equity,
    Drawdown: r.drawdown,
    'Rolling Sharpe': r.rolling,
    Allocation: r.weight,
    'Fund NAV': r.fund.navNet,
    Candles: b.map((x) => x.close),
    Signal: r.signal,
    'Rolling IC': [...Array(b.length - r.factor.icSeries.length).fill(null), ...r.factor.icSeries],
  }[kind]
  const compare = kind === 'Equity curve' ? r.benchmark : null
  const ix = index != null && index < b.length ? index : b.length - 1
  const label = kind === 'Equity curve' ? 'Strategy' : kind === 'Candles' ? 'Close' : kind
  const digits = ['Rolling IC', 'Fund NAV', 'Signal'].includes(kind) ? 4 : 2
  useEffect(() => {
    const el = node.current!
    const line = light ? '#058870' : '#32dcb2',
      loss = light ? '#c4404e' : '#ff797a',
      grid = light ? '#e8ecef' : '#242b32'
    const chart = createChart(el, {
      autoSize: true,
      localization: { locale: 'en-US' },
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: light ? '#526273' : '#98a7b5',
        fontSize: 11,
        fontFamily: 'ui-monospace,Consolas,monospace',
      },
      grid: { vertLines: { visible: false }, horzLines: { color: grid } },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: 0.12 } },
      timeScale: { borderColor: grid, fixLeftEdge: true, fixRightEdge: true, minBarSpacing: 0.01 },
      handleScroll: { vertTouchDrag: false },
    })
    const start = range ? Math.max(0, b.length - range) : 0
    const time = (i: number) => (b[i].time / 1000) as UTCTimestamp
    const format = {
      priceFormat: { type: 'price' as const, precision: digits, minMove: 10 ** -digits },
      priceLineVisible: false,
    }
    if (kind === 'Candles') {
      const s = chart.addSeries(CandlestickSeries, {
        ...format,
        upColor: line,
        downColor: loss,
        wickUpColor: line,
        wickDownColor: loss,
        borderVisible: false,
      })
      s.setData(b.slice(start).map((x, i) => ({ ...x, time: time(start + i) })))
      createSeriesMarkers(
        s,
        r.panels.markers
          .filter((m) => m.index >= start)
          .map((m) => ({
            time: time(m.index),
            position: m.side === 'buy' ? 'belowBar' : 'aboveBar',
            shape: m.side === 'buy' ? 'arrowUp' : 'arrowDown',
            color: m.side === 'buy' ? line : loss,
          })),
      )
    } else {
      if (compare) {
        const s = chart.addSeries(LineSeries, {
          ...format,
          color: light ? '#af7318' : '#ebb568',
          lineWidth: 2,
          lineStyle: LineStyle.Dashed,
          lastValueVisible: false,
        })
        s.setData(compare.slice(start).map((value, i) => ({ time: time(i + start), value })))
      }
      const color = kind === 'Drawdown' ? loss : line
      const s = chart.addSeries(AreaSeries, {
        ...format,
        lineColor: color,
        topColor: color + '42',
        bottomColor: color + '03',
        lineWidth: 2,
      })
      s.setData(
        values
          .slice(start)
          .map((v, i) => (v == null ? { time: time(start + i) } : { time: time(start + i), value: v })),
      )
    }
    chart.timeScale().fitContent()
    chart.subscribeCrosshairMove((e) =>
      hover(typeof e.time === 'number' ? (e.time - b[0].time / 1000) / 86400 : undefined),
    )
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setWide(false)
    }
    document.addEventListener('keydown', key)
    return () => {
      chart.remove()
      document.removeEventListener('keydown', key)
    }
  }, [r, kind, light, range, wide])
  return (
    <section className={'plot ' + (wide ? 'wide' : '')}>
      <div className="row">
        <strong>{kind}</strong>
        <div className="ranges">
          {[30, 90, 180, 0].map((n, i) => (
            <button key={n} aria-pressed={n === range} onClick={() => setRange(n)}>
              {['1M', '3M', '6M', 'All'][i]}
            </button>
          ))}
        </div>
        <button title={wide ? 'Restore chart' : 'Expand chart'} onClick={() => setWide(!wide)}>
          <Icon name={wide ? 'Minimize2' : 'Maximize2'} />
        </button>
      </div>
      <div className="legend">
        <span>
          <i />
          {label} <b>{values[ix] == null ? 'n/a' : number(values[ix], digits)}</b>
        </span>
        {compare && (
          <span>
            <i />
            {'Buy & hold'} <b>{number(compare[ix])}</b>
          </span>
        )}
        <time>{date(b[ix].time)}</time>
      </div>
      <div className="canvas" ref={node} />
    </section>
  )
}
