import { type ReactNode, useState } from 'react'
import { type Experiment, type RecordRow, report, saveFile } from './experiment.ts'
import { providers, date } from './data.ts'
import { type Config, validate } from './engine.ts'
import { Plot, type Kind, number as n, pct } from './Plot.tsx'
import { Icon, type IconName } from './icons.tsx'

export const labs = {
  'Data Explorer': 'Database',
  'Alpha Lab': 'FlaskConical',
  'Strategy Lab': 'ChartNoAxesCombined',
  'Portfolio Lab': 'Layers',
  'Risk Lab': 'ShieldCheck',
  'FICC Lab': 'Landmark',
  'Execution Lab': 'ArrowLeftRight',
  Experiments: 'History',
  Reports: 'FileText',
} satisfies Record<string, IconName>
export type Lab = keyof typeof labs
export function table(headers: string, rows: ReactNode[][]) {
  return (
    <div className="scroll">
      <table>
        <thead>
          <tr>
            {headers.split('|').map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td key={j}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p>No records in this window.</p>}
    </div>
  )
}
export function tradeTable(x: Experiment) {
  return table(
    'Fill date|Side|Quantity|Fill price|Fees|Slippage|Cash|Units|Signal date',
    [...x.result.fills]
      .reverse()
      .map((f) => [
        f.date,
        <b className={f.side === 'buy' ? 'positive' : 'negative'}>{f.side.toUpperCase()}</b>,
        n(f.quantity, 5),
        n(f.price),
        n(f.fee),
        n(f.slippage),
        n(f.cash),
        n(f.units, 5),
        f.signal,
      ]),
  )
}
function strip(rows: [string, string, string?][]) {
  return (
    <div className="metrics">
      {rows.map(([name, v, c]) => (
        <div key={name}>
          <span>{name}</span>
          <strong className={c}>{v}</strong>
        </div>
      ))}
    </div>
  )
}
function Editor({ config, apply }: { config: Config; apply: (c: Config) => void }) {
  const [draft, setDraft] = useState(JSON.stringify(config, null, 2)),
    [error, warn] = useState('')
  return (
    <>
      <textarea
        spellCheck={false}
        aria-label="Strategy JSON"
        className="code"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
      />
      <div className="row">
        <button
          className="cta"
          onClick={() => {
            try {
              const c = JSON.parse(draft)
              validate(c)
              apply(c)
              warn('Parameters applied')
            } catch (e) {
              warn(String(e))
            }
          }}
        >
          Apply parameters
        </button>
        <button onClick={() => setDraft(JSON.stringify(config, null, 2))}>Reset editor</button>
        <output>{error}</output>
      </div>
    </>
  )
}
export function LabView({
  x,
  lab,
  light,
  load,
  config,
  apply,
  records,
  notes,
  write,
}: {
  x: Experiment
  lab: Lab
  light: boolean
  load: (f: File) => void
  config: Config
  apply: (c: Config) => void
  records: RecordRow[]
  notes: string
  write: (s: string) => void
}) {
  const [tab, select] = useState(0),
    [page, setPage] = useState(0)
  const { meta: m, result: r } = x,
    { metrics: a, risk, models, factor: f, corr, fund } = r
  const b = r.panels.candles,
    { bond, curve, call, macro } = models
  const chart = (kind: Kind) => <Plot r={r} kind={kind} light={light} />
  const tabs = (names: string) => (
    <div className="subtabs">
      {names.split('|').map((t, i) => (
        <button key={t} aria-pressed={tab === i} onClick={() => select(i)}>
          {t}
        </button>
      ))}
    </div>
  )
  const money = (v: number) => '$' + n(v)
  const summary = strip([
    ['Total return', pct(m.net), m.net >= 0 ? 'positive' : 'negative'],
    ['Sharpe ratio', n(m.sharpe)],
    ['Max drawdown', pct(-m.dd), 'negative'],
    ['Ann. volatility', n(a.annualizedVol) + '%'],
    ['Fills', String(r.fills.length)],
  ])
  switch (lab) {
    case 'Strategy Lab':
      return (
        <>
          {tabs('Overview|Walk-forward|Sensitivity|Trades|Editor|Notebook')}
          {tab < 4 && summary}
          {tab === 0 && chart('Equity curve')}
          {tab === 1 && (
            <>
              <p>Frozen rule · expanding history · positions carried across windows</p>
              {table(
                'History ends|From|To|Strategy|Buy & hold',
                r.windows.map((w) => [w.through, w.start, w.end, pct(w.net), pct(w.hold)]),
              )}
            </>
          )}
          {tab === 2 &&
            table(
              'Lookback|Return|Sharpe|Max drawdown',
              r.sweep.map((s) => [
                s.lookback,
                pct(s.totalReturnPct),
                n(s.sharpe),
                pct(-s.maxDrawdownPct),
              ]),
            )}
          {tab === 3 && tradeTable(x)}
          {tab === 4 && <Editor config={config} apply={apply} />}
          {tab === 5 && (
            <>
              <h3>Research notes · session only</h3>
              <textarea
                className="code"
                aria-label="Research notes"
                value={notes}
                onChange={(e) => write(e.target.value)}
              />
              <button
                className="outline"
                onClick={() => saveFile('notebook.md', report(x) + '\n\n' + notes)}
              >
                <Icon name="Download" /> Export notebook
              </button>
            </>
          )}
        </>
      )
    case 'Data Explorer':
      return (
        <>
          {tabs('Candles|Rows|Quality|Providers')}
          <div className="row info">
            <span>
              {b.length} days · {m.from} / {m.to}
            </span>
            <label className="outline">
              <Icon name="Upload" />
              Import
              <input
                type="file"
                accept=".json,.csv"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) load(file)
                  e.target.value = ''
                }}
              />
            </label>
          </div>
          {tab === 0 && chart('Candles')}
          {tab === 1 && (
            <>
              {table(
                'UTC|Open|High|Low|Close|Volume|Earnings as of',
                b
                  .slice(page * 35, (page + 1) * 35)
                  .map((v) => [
                    date(v.time),
                    n(v.open),
                    n(v.high),
                    n(v.low),
                    n(v.close),
                    n(v.volume, 0),
                    v.availableAt == null ? 'Unknown' : date(v.availableAt),
                  ]),
              )}
              <div className="row">
                <button disabled={!page} onClick={() => setPage(page - 1)}>
                  Previous
                </button>
                {page + 1} / {Math.ceil(b.length / 35)}
                <button disabled={(page + 1) * 35 >= b.length} onClick={() => setPage(page + 1)}>
                  Next
                </button>
              </div>
            </>
          )}
          {tab === 2 && (
            <>
              {table('Diagnostic|Value', [
                ['Source', m.source],
                ['Missing days', r.q.gaps],
                ['Absolute move > 20%', r.q.outliers],
                ['Unknown feature timestamps', r.q.undated],
                ['PIT status', m.source === 'Synthetic' ? 'Simulated' : 'Not independently verified'],
              ])}
              <p>SHA-256 · {m.hash}</p>
            </>
          )}
          {tab === 3 && (
            <>
              {providers.map((p) => (
                <p key={p}>{p}</p>
              ))}
              <p>Daily UTC · Unix ms · 100–10,000 consecutive bars</p>
              <code>time,open,high,low,close,volume[,earnings,availableAt]</code>
            </>
          )}
        </>
      )
    case 'Alpha Lab':
      return (
        <>
          {tabs('Signal|Rolling IC|Quantiles|Decay|Correlation|Templates')}
          {strip([
            ['IC', n(f.ic, 4)],
            ['Rank IC', n(f.rankIc, 4)],
            ['ICIR', n(f.icir, 3)],
            ['Turnover', n(100 * f.turnover) + '%'],
            ['Pairs', String(f.n)],
          ])}
          {tab === 0 && chart('Signal')}
          {tab === 1 && chart('Rolling IC')}
          {tab === 2 &&
            table(
              'Time-series bucket|Next return|Pairs',
              f.quantileReturns.map((q) => [q.quantile, pct(100 * q.meanReturn), q.count]),
            )}
          {tab === 3 &&
            table(
              'Horizon|IC',
              f.icDecay.map((v, i) => [i + 1, n(v, 4)]),
            )}
          {tab === 4 &&
            table(
              'Factor|' + corr.factorNames.join('|'),
              corr.correlationMatrix.map((row, i) => [
                corr.factorNames[i],
                ...row.map((v) => (
                  <span
                    className="heat"
                    style={{
                      background:
                        (v >= 0 ? '#1abc9c' : '#e96267') +
                        Math.round(Math.abs(v) * 120)
                          .toString(16)
                          .padStart(2, '0'),
                    }}
                  >
                    {n(v, 3)}
                  </span>
                )),
              ]),
            )}
          {tab === 5 && (
            <div className="stack">
              {['Momentum', '3-day reversal', 'Earnings yield', 'Blended'].map((t, i) => (
                <button
                  className="outline"
                  key={t}
                  onClick={() =>
                    apply({ ...config, trend: [100, 0, 0, 70][i], value: [0, 0, 100, 10][i] })
                  }
                >
                  {t}
                </button>
              ))}
              <Editor key={JSON.stringify(config)} config={config} apply={apply} />
            </div>
          )}
        </>
      )
    case 'Portfolio Lab':
      return (
        <>
          {tabs('Exposure|Rolling Sharpe|Return distribution')}
          {strip([
            ['Equity', money(r.equity.at(-1)!)],
            ['Exposure', n(r.weight.at(-1)!) + '%'],
            ['Cash', money(r.panels.portfolio.cash)],
            ['Hold return', pct(m.hold)],
          ])}
          {tab < 2 ? (
            chart(tab ? 'Rolling Sharpe' : 'Allocation')
          ) : (
            <section className="distribution">
              {r.bins.map((z) => (
                <div key={z.label}>
                  {z.label}
                  <i style={{ width: (100 * z.n) / Math.max(...r.bins.map((s) => s.n)) + '%' }} />
                  {z.n}
                </div>
              ))}
            </section>
          )}
        </>
      )
    case 'Risk Lab':
      return (
        <>
          {tabs('Drawdown|Stress & factors|Options')}
          {strip([
            ['Daily VaR 95', n(risk.var95 * 100) + '%'],
            ['CVaR 95', n(risk.cvar95 * 100) + '%'],
            ['Beta', n(risk.beta)],
            ['Tracking error', n(risk.trackingError) + '%'],
          ])}
          {tab === 0 && chart('Drawdown')}
          {tab === 1 && (
            <>
              {table(
                'Spot shock|Asset P&L|Cash P&L',
                r.stress.map((s) => [pct(100 * s.move), money(s.pnl), '$0.00']),
              )}
              <p>
                Market factor beta {n(risk.beta, 4)} · one risky sleeve, cash risk zero. Volatility
                contribution {n(a.annualizedVol)} pp.
              </p>
            </>
          )}
          {tab === 2 && (
            <>
              <p>Synthetic European call · S = K = 100 · 6M · 20% volatility · rate {m.config.rate}%</p>
              {table(
                'Black–Scholes|Estimate',
                Object.entries(call).map(([k, v]) => [k, typeof v === 'number' ? n(v, 5) : v]),
              )}
            </>
          )}
        </>
      )
    case 'FICC Lab':
      return (
        <>
          {tabs('Zero curve|Bond|FX & metals')}
          {tab === 0 && (
            <>
              <h3>Synthetic annual spot rates · 4% coupon · face 100</h3>
              <svg viewBox="0 0 520 132" className="curve" aria-label="Zero curve">
                <polyline
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  points={curve
                    .map((v, i) => 36 + i * 110 + ',' + (92 - (v.rate - curve[0].rate) * 12000))
                    .join(' ')}
                />
                {curve.map((v, i) => (
                  <g
                    key={i}
                    transform={
                      'translate(' + (36 + i * 110) + ',' + (92 - (v.rate - curve[0].rate) * 12000) + ')'
                    }
                  >
                    <circle r="4" fill="currentColor" />
                    <text y="-13" textAnchor="middle" fill="currentColor">
                      {n(v.rate * 100, 1)}%
                    </text>
                  </g>
                ))}
              </svg>
              {table(
                'Maturity|Rate|PV|Key DV01|+' + m.config.shock + ' bp',
                curve.map((p) => [
                  p.t + 'Y',
                  n(p.rate * 100) + '%',
                  n(p.pv, 4),
                  n(p.dv01, 6),
                  n(p.shock, 5),
                ]),
              )}
            </>
          )}
          {tab === 1 && (
            <>
              <p>Core · flat YTM, separate from spot-curve PV</p>
              {table(
                'Bond analytics|Value',
                Object.entries(bond).map(([k, v]) => [k, n(v, 6)]),
              )}
            </>
          )}
          {tab === 2 && (
            <>
              <p>Synthetic USD rates · 1Y EUR at 2.5% · assumed gold / silver elasticities −5 / −7</p>
              {table(
                'USD bp|EUR/USD|1Y forward|Gold|Silver',
                macro.map((v) => [v.bp, n(v.spot, 4), n(v.forward, 4), n(v.gold), n(v.silver)]),
              )}
            </>
          )}
        </>
      )
    case 'Execution Lab':
      return (
        <>
          {tabs('Orders & fills|Fund NAV|Costs')}
          {strip([
            ['Filled', String(r.fills.length)],
            ['Units', n(r.panels.portfolio.units, 4)],
            ['Fees', money(r.fees)],
            ['Slippage', money(r.slippage)],
          ])}
          {tab === 0 && tradeTable(x)}
          {tab === 1 && chart('Fund NAV')}
          {tab === 2 &&
            table('Paper execution|Cost', [
              ['Transaction fees', money(r.fees)],
              ['Price impact assumption', money(r.slippage)],
              ['Management fee', money(fund.managementFeeTotal)],
              ['Incentive fee', money(fund.performanceFeeTotal)],
              ['Fund return after fees', pct(fund.netReturnPct)],
            ])}
        </>
      )
    case 'Experiments':
      return (
        <>
          <div className="row info">
            <strong>Local history · {records.length} / 30</strong>
            <button
              className="outline"
              onClick={() => saveFile('runs.json', JSON.stringify(records, null, 2))}
            >
              <Icon name="Download" /> Export
            </button>
          </div>
          {table(
            'ID|Data|Lookback|Return|vs current¹|Sharpe|Max DD|UTC',
            records.map((h) => [
              h.id.slice(0, 8),
              h.name,
              h.config.lookback,
              pct(h.net),
              h.hash === m.hash ? n(h.net - m.net) + ' pp' : 'Different data',
              n(h.sharpe),
              pct(-h.dd),
              h.timestamp,
            ]),
          )}
          <p>¹ Same dataset hash only · cached summaries, no file contents</p>
        </>
      )
    case 'Reports':
      return (
        <>
          <div className="row info">
            <button className="outline" onClick={() => saveFile('report.md', report(x))}>
              <Icon name="Download" /> Markdown
            </button>
            <button className="outline" onClick={() => saveFile('experiment.json', JSON.stringify(x))}>
              <Icon name="Download" /> JSON + data
            </button>
          </div>
          <pre>{report(x)}</pre>
        </>
      )
  }
}
