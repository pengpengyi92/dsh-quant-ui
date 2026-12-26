import { ArrowUpRight, ChartCandlestick, Database, TerminalSquare, ArrowRight, Activity } from 'lucide-react'
import { keys } from '../database/types'
import { registry, manifestUrl, type Run } from '../runtime/adapters'
import { modules, type Page } from './config'
import { Snapshot, type useChartData } from '../Workbench'
import { Badge, useCatalog, ImportButtons } from './catalog'
import { RunList, type HistoryModel } from './History'

export type Entry = { time: string; text: string; error: boolean }
export function LogRows({ logs }: { logs: Entry[] }) {
  return (
    <div className="logs">
      {logs.map((l, i) => (
        <div key={i}>
          <time>{l.time}</time>
          <span className={l.error ? 'negative' : ''}>{l.text}</span>
        </div>
      ))}
    </div>
  )
}
export function Dashboard({
  navigate,
  dark,
  charts,
  logs,
  runs,
  open,
}: {
  navigate: (p: Page) => void
  dark: boolean
  charts: ReturnType<typeof useChartData>
  logs: Entry[]
  runs: HistoryModel
  open: (r?: Run) => void
}) {
  const { schema, name, connected, error } = useCatalog()
  const count = (table: string) => schema.find((r) => r.name === table)?.count ?? '—'
  return (
    <>
      <div className="heading row">
        <h1>Workspace overview</h1>
        <div className="row right">
          <button onClick={() => navigate('database')}>
            <Database />
            Data Explorer
          </button>
          <button className="primary" onClick={() => navigate('sql')}>
            <TerminalSquare />
            SQL Editor
          </button>
        </div>
      </div>
      <div className="modules">
        {keys.map((key) => {
          const m = modules[key]
          return (
            <button key={key} className={'box module ' + key} onClick={() => navigate(key)}>
              <div className="row">
                <span className="symbol">
                  <m.icon />
                </span>
                <b>{key}</b>
                <ArrowUpRight className="right" />
              </div>
              <strong>{m.title}</strong>
              <p>{m.about}</p>
            </button>
          )
        })}
      </div>
      <div className="split">
        <section className="box market">
          <div className="row block">
            <ChartCandlestick />
            <h2>Chart workbench</h2>
            <button className="bare right" onClick={() => navigate('charts')}>
              Open charts <ArrowUpRight />
            </button>
          </div>
          <Snapshot dark={dark} model={charts} />
        </section>
        <section className="box catalog-summary">
          <div className="row block">
            <Database />
            <h2>Data catalog</h2>
          </div>
          <div className="catalog-body">
            <div>
              <Badge />
              {connected ? <p>{name}</p> : <p>Open a local SQLite file or explore the demo catalog.</p>}
            </div>
            {error && <p role="alert">{error}</p>}
            <div className="stats">
              {(
                [
                  ['Resources', count('catalog_item'), 'database'],
                  ['Papers', count('research_publication'), 'papers'],
                  ['Links', count('catalog_link'), 'database'],
                ] as const
              ).map(([label, n, p]) => (
                <button key={label} className="bare" onClick={() => navigate(p)}>
                  <span>{label}</span>
                  <b>{n}</b>
                </button>
              ))}
            </div>
            <a className="row tools" href={manifestUrl} target="_blank" rel="noreferrer">
              <span>Plugin tools</span>
              <small>Manifest</small>
              <b className="right">{registry.listTools().length}</b>
              <ArrowUpRight />
            </a>
            <ImportButtons />
          </div>
        </section>
      </div>
      <div className="split lower">
        <RunList compact model={runs} open={open} />
        <section className="box activity">
          <div className="row block">
            <Activity />
            <h2>Recent activity</h2>
          </div>
          <LogRows logs={logs.slice(0, 4)} />
          <button className="bare" onClick={() => navigate('jobs')}>
            Cron Jobs <ArrowRight />
          </button>
        </section>
      </div>
    </>
  )
}
