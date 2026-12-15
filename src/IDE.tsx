import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { LabView, type Lab, labs, table } from './Labs.tsx'
import { type Dataset, demo, importDataset, date } from './data.ts'
import { defaults, type Config, bounds, validate } from './engine.ts'
import {
  type Experiment,
  type Tool,
  tools,
  restore,
  historyKey,
  saveFile,
  output,
  readHost,
} from './experiment.ts'
import { pct, number as fmt } from './Plot.tsx'
import { Icon } from './icons.tsx'
const names = Object.keys(labs) as Lab[]
const fields: [Exclude<keyof Config, 'neutral'>, string, string][] = [
  ['lookback', 'Lookback', 'days'],
  ['trend', 'Momentum', '%'],
  ['value', 'Value', '%'],
  ['weight', 'Target weight', '%'],
  ['rebalance', 'Rebalance', 'days'],
  ['capital', 'Capital', 'USD'],
  ['fee', 'Commission', 'bps'],
  ['slippage', 'Slippage', 'bps'],
  ['management', 'Management', '%'],
  ['carry', 'Performance', '%'],
  ['rate', 'Yield', '%'],
  ['shock', 'Rate shock', 'bp'],
]
const projectNames = ['Momentum blend', 'Mean reversion']
const consoles = ['Logs', 'Terminal', 'Problems', 'Output', 'Benchmarks']
const initial = demo()
const hypothesis = 'A trailing momentum and reversal blend improves on buy & hold after trading costs.'
function read(k: string) {
  try {
    return localStorage.getItem(k)
  } catch {
    return null
  }
}
function stamp() {
  return new Date().toISOString().slice(11, 19)
}
function resize(
  e: PointerEvent<HTMLDivElement>,
  move: (delta: number) => void,
  axis: 'clientX' | 'clientY',
) {
  e.preventDefault()
  const start = e[axis]
  const drag = (v: globalThis.PointerEvent) => move(start - v[axis])
  document.addEventListener('pointermove', drag)
  document.addEventListener('pointerup', () => document.removeEventListener('pointermove', drag), {
    once: true,
  })
}
export default function IDE() {
  const [light, theme] = useState(read('dsh.mode') === 'light')
  const [lab, active] = useState<Lab>('Strategy Lab'),
    [tabs, open] = useState<Lab[]>(['Strategy Lab', 'Data Explorer', 'Risk Lab'])
  const [left, sidebar] = useState(innerWidth >= 1120),
    [right, panel] = useState(innerWidth >= 900)
  const [width, setWidth] = useState(272),
    [height, setHeight] = useState(157),
    [collapsed, collapse] = useState(false)
  const [pane, inspect] = useState(0),
    [bottom, show] = useState(0),
    [settings, toggle] = useState(false)
  const [dataset, source] = useState(initial),
    [from, start] = useState(date(initial.bars[0].time)),
    [to, end] = useState(date(initial.bars.at(-1)!.time))
  const [project, choose] = useState(0),
    [config, apply] = useState(defaults),
    [question, ask] = useState(hypothesis),
    [notes, write] = useState('')
  const [x, result] = useState<Experiment>(),
    [busy, running] = useState(false),
    [records, history] = useState(() => restore(read(historyKey)))
  const [logs, log] = useState<string[]>([]),
    [errors, problem] = useState<string[]>([]),
    [tool, pick] = useState<Tool>('pipeline'),
    [remote, hostData] = useState('')
  const worker = useRef<Worker>()
  const measured = useRef<Dataset>()
  const add = (...lines: string[]) =>
    log((old) => [...lines.map((s) => stamp() + ' ' + s), ...old].slice(0, 100))
  function go(key: Lab) {
    active(key)
    requestAnimationFrame(() =>
      document.querySelector('.tabs .selected')?.scrollIntoView({ inline: 'nearest', block: 'nearest' }),
    )
    open((old) => (old.includes(key) ? old : [...old, key]))
    if (innerWidth < 900) panel(false)
    if (innerWidth < 1120) sidebar(false)
  }
  function stop() {
    worker.current?.terminate()
    worker.current = undefined
    running(false)
  }
  function fail(e: unknown) {
    stop()
    problem((a) => [String(e), ...a].slice(0, 30))
    show(2)
    collapse(false)
  }
  function run(data = dataset, c = config, a = from, z = to, k: Tool = 'pipeline', h = question) {
    stop()
    try {
      validate(c)
      if (!a || !z || a > z) throw Error('Invalid date selection')
      const bars = data.bars.filter((b) => date(b.time) >= a && date(b.time) <= z)
      const w = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
      worker.current = w
      running(true)
      add('RUN     ' + k + '  /  ' + data.name + '  /  ' + data.source)
      w.onerror = (e) => {
        if (worker.current === w) fail(e.message)
      }
      w.onmessage = ({
        data: { experiment, error },
      }: {
        data: { experiment: Experiment; error: string }
      }) => {
        if (worker.current !== w) return
        if (error) {
          fail(error)
          return
        }
        const m = experiment.meta
        measured.current = data
        result(experiment)
        stop()
        const next = [m, ...records].slice(0, 30)
        history(next)
        try {
          localStorage.setItem(historyKey, JSON.stringify(next))
        } catch {
          add('WARN    Session only; storage unavailable')
        }
        add(
          'DONE    ' + k + '  /  ' + m.id.slice(0, 8) + '  /  ' + fmt(m.ms, 1) + ' ms',
          'RISK    Sharpe ' + fmt(m.sharpe) + '  ·  Max drawdown ' + pct(-m.dd),
          'PAPER   ' + experiment.result.fills.length + ' fills  ·  Net return ' + pct(m.net),
          'DATA    ' + m.rows + ' daily bars  /  SHA-256 ' + m.hash.slice(0, 12),
        )
        show(k === 'pipeline' ? 0 : 3)
        if (k !== 'pipeline') go(tools[k] as Lab)
      }
      w.postMessage({ dataset: { ...data, bars }, config: c, hypothesis: h, tool: k })
    } catch (e) {
      fail(e)
    }
  }
  useEffect(() => {
    run()
    return () => worker.current?.terminate()
  }, [])
  function useData(d: Dataset) {
    const a = date(d.bars[0].time),
      z = date(d.bars.at(-1)!.time)
    source(d)
    start(a)
    end(z)
    run(d, config, a, z)
  }
  async function load(file: File) {
    try {
      if (file.size > 2000000) throw Error('File exceeds 2 MB')
      useData(importDataset(file.name, await file.text()))
    } catch (e) {
      fail(e)
    }
  }
  function preset(i: number) {
    const c = i ? { ...defaults, trend: 0, rebalance: 1 } : defaults
    const h = i ? 'Three-day reversal beats buy & hold after costs.' : hypothesis
    choose(i)
    apply(c)
    ask(h)
    run(dataset, c, from, to, 'pipeline', h)
    go('Strategy Lab')
  }
  function command(value: string) {
    const cmd = value.trim()
    if (cmd === 'run') run()
    else if (cmd === 'clear') log([])
    else if (cmd === 'report') go('Reports')
    else if (cmd === 'stop') {
      stop()
      add('STOP    Cancelled')
    } else add('LOCAL   run / stop / clear / report')
  }
  const m = x?.meta,
    dirty =
      m &&
      (JSON.stringify(m.config) !== JSON.stringify(config) ||
        measured.current !== dataset ||
        from !== m.from ||
        to !== m.to ||
        question !== m.hypothesis)
  const setW = (v: number) => setWidth(Math.max(242, Math.min(v, 420)))
  const setH = (v: number) => setHeight(Math.max(105, Math.min(v, innerHeight * 0.5)))
  const field = ([key, label, unit]: (typeof fields)[number]) => (
    <label key={key}>
      {label}
      <span className="numeric">
        <input
          type="number"
          min={bounds[key][0]}
          max={bounds[key][1]}
          value={Number.isNaN(config[key]) ? '' : config[key]}
          onChange={(e) => apply({ ...config, [key]: e.target.valueAsNumber })}
        />
        {unit}
      </span>
    </label>
  )
  const mode = () => {
    theme(!light)
    try {
      localStorage.setItem('dsh.mode', light ? 'dark' : 'light')
    } catch {}
  }
  return (
    <div
      className={'ide ' + (light ? 'light' : '')}
      style={
        {
          '--right': width + 'px',
          '--bottom': collapsed ? '35px' : height + 'px',
        } as React.CSSProperties
      }
    >
      <header>
        <button
          className="mobile"
          title="Explorer"
          onClick={() => {
            sidebar(!left)
            panel(false)
          }}
        >
          <Icon name="Menu" />
        </button>
        <a className="brand" href="https://research-ide.dsh-quant-site.pages.dev/" title="Project overview" target="_blank" rel="noreferrer">
          <img src="./whale.svg" alt="" />
          dsh-quant <small>IDE</small>
        </a>
        <button className="desktop" title="Toggle explorer" onClick={() => sidebar(!left)}>
          <Icon name="PanelLeft" />
        </button>
        <label className="chooser desktop">
          <Icon name="Folder" />
          <select aria-label="Project" value={project} onChange={(e) => preset(+e.target.value)}>
            {projectNames.map((p, i) => (
              <option key={p} value={i}>
                {p}
              </option>
            ))}
          </select>
        </label>
        <span className="spacer" />
        <span className="status desktop">
          <i />
          Offline demo
        </span>
        <button title="Toggle theme" onClick={mode}>
          <Icon name={light ? 'Moon' : 'Sun'} />
        </button>
        <button title="Settings" onClick={() => toggle(true)}>
          <Icon name="Settings2" />
        </button>
        <button
          title="Toggle inspector"
          aria-pressed={right}
          onClick={() => {
            panel(!right)
            if (innerWidth < 1120) sidebar(false)
          }}
        >
          <Icon name="PanelRight" />
        </button>
        <button
          className={'cta ' + (busy ? 'stop' : '')}
          onClick={() => {
            if (busy) {
              stop()
              add('STOP    Cancelled')
            } else run()
          }}
        >
          <Icon name={busy ? 'Square' : 'Play'} size={14} />
          {busy ? 'Stop' : 'Run'}
          <span className="desktop">{busy ? '' : 'experiment'}</span>
        </button>
      </header>
      <div className="body">
        {left && (
          <aside className="nav">
            <div className="mobile">
              <select
                aria-label="Mobile project"
                value={project}
                onChange={(e) => preset(+e.target.value)}
              >
                {projectNames.map((p, i) => (
                  <option key={p} value={i}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <h5>Workspace</h5>
            <select
              aria-label="Workspace"
              value={dataset.source === 'Synthetic' ? dataset.name : 'file'}
              onChange={(e) => useData(e.target.value === 'BTC-USD' ? demo() : demo('ETH-USD', 304))}
            >
              <option>BTC-USD</option>
              <option>ETH-USD</option>
              {dataset.source === 'Local file' && <option value="file">{dataset.name}</option>}
            </select>
            {names.map((key, i) => (
              <div key={key}>
                {(i === 0 || i === 7) && <h5>{i ? 'Results' : 'Research'}</h5>}
                <button aria-current={lab === key} onClick={() => go(key)}>
                  <Icon name={labs[key]} size={17} />
                  {key}
                </button>
              </div>
            ))}
            <a href="?classic=1">
              <Icon name="PanelsTopLeft" />
              Classic charts
            </a>
          </aside>
        )}
        <main>
          <div className="tabs">
            {tabs.map((t) => (
              <div key={t} className={lab === t ? 'selected' : ''}>
                <button onClick={() => go(t)}>
                  <Icon name={labs[t]} size={14} />
                  {t}
                </button>
                {tabs.length > 1 && (
                  <button
                    title={'Close ' + t}
                    onClick={() => {
                      const a = tabs.filter((k) => k !== t)
                      open(a)
                      if (lab === t) active(a.at(-1)!)
                    }}
                  >
                    <Icon name="X" size={13} />
                  </button>
                )}
              </div>
            ))}
          </div>
          <div className="work" key={lab}>
            <div className="title row">
              <div>
                <h2>
                  {lab === 'Strategy Lab'
                    ? m?.config.trend === 0 && m.config.value === 0
                      ? 'Mean reversion'
                      : 'Momentum & reversal'
                    : lab}
                </h2>
                <div className="subtitle">
                  <span>{m?.name}</span>
                  <em>{m?.source}</em>
                  <span>1D</span>
                  <span>
                    {m?.from} / {m?.to}
                  </span>
                </div>
              </div>
              <span className="spacer" />
              {dirty && <span className="warn">Last completed run</span>}
              <button
                title="Export experiment JSON with data"
                className="outline"
                disabled={!x}
                onClick={() => x && saveFile('experiment.json', JSON.stringify(x))}
              >
                <Icon name="Download" />
                <span className="desktop">Export</span>
              </button>
            </div>
            {x ? (
              <LabView
                key={x.meta.id}
                {...{ lab, x, light, load, config, apply, records, notes, write }}
              />
            ) : (
              <p>{busy ? 'Starting local experiment…' : 'No completed run'}</p>
            )}
          </div>
          <section className="console">
            <div
              className="handle h"
              role="separator"
              aria-label="Resize console"
              tabIndex={0}
              onPointerDown={(e) => resize(e, (d) => setH(height + d), 'clientY')}
              onKeyDown={(e) => {
                if (e.key.startsWith('Arrow')) setH(height + (e.key === 'ArrowUp' ? 15 : -15))
              }}
            />
            <div className="row">
              {consoles.map((s, i) => (
                <button
                  key={s}
                  aria-pressed={bottom === i}
                  onClick={() => {
                    show(i)
                    collapse(false)
                  }}
                >
                  {i === 0 && <Icon name="Terminal" size={14} />}
                  {s}
                  {i === 2 && ' (' + errors.length + ')'}
                </button>
              ))}
              <span className="spacer" />
              <button title="Toggle console" onClick={() => collapse(!collapsed)}>
                <Icon name={collapsed ? 'Plus' : 'ChevronDown'} />
              </button>
            </div>
            {!collapsed && (
              <div className="output" role="log">
                {bottom === 1 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault()
                      const v = e.currentTarget.command
                      command(v.value)
                      v.value = ''
                    }}
                  >
                    <span>local &gt; </span>
                    <input name="command" placeholder="help" aria-label="Local command" />
                  </form>
                )}
                {bottom < 2 &&
                  logs.map((l, i) => (
                    <div className="log" key={i}>
                      <time>{l.slice(0, 8)}</time>
                      <b>{l.slice(9, 16)}</b>
                      {l.slice(17)}
                    </div>
                  ))}
                {bottom === 2 && <pre>{errors.join('\n') || 'No problems'}</pre>}
                {bottom === 3 && x && (
                  <pre>{JSON.stringify(output(x.result, x.meta.tool), null, 2)}</pre>
                )}
                {bottom === 4 &&
                  m &&
                  table('Series|Return|Difference', [
                    ['Strategy', pct(m.net), fmt(m.net - m.hold) + ' pp'],
                    ['Buy & hold', pct(m.hold), '—'],
                  ])}
              </div>
            )}
          </section>
        </main>
        {right && (
          <aside className="inspector">
            <div
              className="handle v"
              role="separator"
              aria-orientation="vertical"
              aria-label="Resize inspector"
              tabIndex={0}
              onPointerDown={(e) => resize(e, (d) => setW(width + d), 'clientX')}
              onKeyDown={(e) => {
                if (e.key.startsWith('Arrow')) setW(width + (e.key === 'ArrowLeft' ? 15 : -15))
              }}
            />
            <div className="row switch">
              {(['SlidersHorizontal', 'Wrench', 'Bot'] as const).map((ic, i) => (
                <button key={i} aria-pressed={pane === i} onClick={() => inspect(i)}>
                  <Icon name={ic} size={15} />
                  {['Params', 'Tools', 'Agent'][i]}
                </button>
              ))}
            </div>
            <div className="insides">
              {pane === 0 ? (
                <>
                  <div className="row">
                    <strong>Parameters</strong>
                    <span className="spacer" />
                    <button title="Reset parameters" onClick={() => apply(defaults)}>
                      <Icon name="RefreshCw" size={14} />
                    </button>
                  </div>
                  <h5>Alpha signal</h5>
                  {fields.slice(0, 3).map(field)}
                  <label>
                    Reversal<span>{fmt(100 - config.trend - config.value, 0)}%</span>
                  </label>
                  <label>
                    Style neutral
                    <input
                      type="checkbox"
                      checked={config.neutral}
                      onChange={(e) => apply({ ...config, neutral: e.target.checked })}
                    />
                  </label>
                  <h5>Portfolio</h5>
                  {fields.slice(3, 6).map(field)}
                  <h5>Trading costs</h5>
                  {fields.slice(6, 8).map(field)}
                  <details open={lab === 'FICC Lab' || lab === 'Execution Lab'}>
                    <summary>Fund & rates</summary>
                    {fields.slice(8).map(field)}
                  </details>
                  <details open={lab === 'Data Explorer'}>
                    <summary>Data window</summary>
                    <label>
                      From
                      <input type="date" value={from} onChange={(e) => start(e.target.value)} />
                    </label>
                    <label>
                      To
                      <input type="date" value={to} onChange={(e) => end(e.target.value)} />
                    </label>
                  </details>
                </>
              ) : pane === 1 ? (
                <>
                  <h3>Local tools</h3>
                  <select aria-label="Tool" value={tool} onChange={(e) => pick(e.target.value as Tool)}>
                    {Object.keys(tools).map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <p>Full pipeline · selected output</p>
                  <button
                    disabled={busy}
                    className="cta"
                    onClick={() => run(dataset, config, from, to, tool)}
                  >
                    <Icon name="Play" />
                    Run tool
                  </button>
                  <h5>Input schema · integers</h5>
                  {table(
                    'Parameter|Range',
                    Object.entries(bounds)
                      .map(([k, v]) => [k, v.join(' … ')])
                      .concat([['neutral', 'boolean']]),
                  )}
                  <h5>Host bridge</h5>
                  <button
                    className="outline"
                    onClick={async () => {
                      try {
                        hostData(JSON.stringify((await readHost(window.dshResearch)).portfolio, null, 2))
                      } catch (e) {
                        hostData(String(e))
                      }
                    }}
                  >
                    Read host portfolio
                  </button>
                  <pre>{remote}</pre>
                </>
              ) : (
                <>
                  <h3>Research assistant</h3>
                  <p>Offline rules · no AI service</p>
                  <h5>Hypothesis</h5>
                  <textarea
                    aria-label="Hypothesis"
                    value={question}
                    onChange={(e) => ask(e.target.value)}
                    maxLength={500}
                  />
                  {m && x && (
                    <>
                      <h5>Evidence</h5>
                      <p>
                        Strategy vs benchmark: {fmt(m.net - m.hold)} pp.{' '}
                        {x.result.windows.filter((v) => v.net > v.hold).length} of 3 forward windows
                        ahead.
                      </p>
                      <p>
                        {m.net < m.hold
                          ? 'Check cash drag and trading costs.'
                          : 'Compare adjacent lookbacks before interpreting the spread.'}
                      </p>
                      <button
                        className="outline"
                        onClick={() => go(m.net < m.hold ? 'Execution Lab' : 'Strategy Lab')}
                      >
                        Inspect results
                      </button>
                      <h5>Diagnostics</h5>
                      <p>
                        {x.result.q.undated} bars without availability times. {x.result.q.outliers} large
                        moves. {m.limits}
                      </p>
                    </>
                  )}
                </>
              )}
            </div>
          </aside>
        )}
      </div>
      <footer>
        <span>
          <i />
          Local engine
        </span>
        <span>Paper only</span>
        <span className="spacer" />
        {m && (
          <span className="desktop">
            {m.rows} bars · {m.id.slice(0, 8)} · {fmt(m.ms, 1)} ms
          </span>
        )}
        <span>v0.2.0 RC</span>
      </footer>
      {settings && (
        <dialog open>
          <div className="row">
            <h3>Settings</h3>
            <span className="spacer" />
            <button title="Close settings" onClick={() => toggle(false)}>
              <Icon name="X" />
            </button>
          </div>
          <label>
            Light theme
            <input type="checkbox" checked={light} onChange={mode} />
          </label>
          <p>
            Device history · up to 30 summaries including file names and hypotheses. No raw bars stored.
          </p>
          <button
            className="outline"
            onClick={() => {
              try {
                localStorage.removeItem(historyKey)
                history([])
              } catch (e) {
                fail(e)
              }
              toggle(false)
            }}
          >
            Clear local history
          </button>
        </dialog>
      )}
    </div>
  )
}
