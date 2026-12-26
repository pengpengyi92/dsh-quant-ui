import { useState, useEffect, useRef, useCallback } from 'react'
import {
  Search,
  Menu,
  Sun,
  Moon,
  PanelBottom,
  ChevronUp,
  ChevronDown,
  PlugZap,
  Settings2,
  X,
  Terminal,
  LockKeyhole,
  Database,
  ArrowUpFromLine,
} from 'lucide-react'
import Workbench, { useChartData } from './Workbench'
import { Dashboard, LogRows, type Entry } from './app/Dashboard'
import { Context, Badge, useConnection, ImportButtons } from './app/catalog'
import { Explorer } from './app/Explorer'
import { Editor } from './app/Editor'
import { RuntimePage, useRuns } from './app/History'
import { pages, sections, preference, remember, isModule, type Page } from './app/config'
import { keys } from './database/types'
import type { Run } from './runtime/adapters'
import './ide.css'

const now = () => new Date().toLocaleTimeString('en-GB', { hour12: false })
const tabs: Page[] = ['dashboard', 'database', 'sql', 'PAAT', 'PCPT', 'PRT', 'PET', 'charts']
export default function App() {
  const [page, setPage] = useState<Page>('dashboard')
  const [dark, theme] = useState(() => preference('theme') === 'dark')
  const [drawer, menu] = useState(false)
  const [panel, expand] = useState(false)
  const [errorsOnly, filter] = useState(false)
  const [search, searchFor] = useState('')
  const [term, setTerm] = useState('')
  const [visit, bump] = useState(0)
  const [selected, select] = useState<Run>()
  const [logs, setLogs] = useState<Entry[]>(() => [{ text: 'Workspace opened', time: now(), error: false }])
  const log = useCallback(
    (text: string, error = false) => setLogs((l) => [{ text, error, time: now() }, ...l].slice(0, 80)),
    [],
  )
  const c = useConnection(log)
  const model = useChartData(),
    runs = useRuns()
  const main = useRef<HTMLElement>(null),
    input = useRef<HTMLInputElement>(null)
  const tabRef = useRef<HTMLDivElement>(null)
  function navigate(p: Page, q = '') {
    setPage(p)
    menu(false)
    setTerm(q)
    searchFor(q)
    bump((v) => v + 1)
    select(undefined)
    log(pages[p].title + ' opened')
    if (isModule(p)) remember('module', p)
    main.current?.scrollTo(0, 0)
  }
  function open(run?: Run) {
    navigate('history')
    select(run)
  }
  function toggle() {
    theme(!dark)
    remember('theme', dark ? 'light' : 'dark')
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        input.current?.focus()
        input.current?.select()
      }
      if (e.key === 'Escape') {
        menu(false)
        expand(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    tabRef.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [page])
  useEffect(() => {
    if (model.error) log(model.error, true)
    else if (model.data) log('Chart loaded · ' + model.source)
  }, [model.data, model.error, model.source, log])
  const activeTab = page === 'PDAT' ? 'database' : page
  const lastModule = keys.find((k) => k === preference('module'))
  const errors = logs.filter((l) => l.error)
  const themeIcon = dark ? <Sun /> : <Moon />
  return (
    <Context.Provider value={c}>
      <div className={'ide' + (dark ? ' dark' : '')}>
        {c.picker}
        <div className="topbar">
          <button className="bare mobile" aria-label="Open navigation" onClick={() => menu(true)}>
            <Menu />
          </button>
          <button className="brand bare" onClick={() => navigate('dashboard')}>
            <span className="mark">
              <i />
              <i />
              <i />
            </span>
            DSH Quant <span>IDE</span>
          </button>
          <form
            className="search global"
            onSubmit={(e) => {
              e.preventDefault()
              navigate('database', search.trim())
            }}
          >
            <Search />
            <input
              type="search"
              ref={input}
              value={search}
              onChange={(e) => searchFor(e.target.value)}
              aria-label="Search resources"
              placeholder="Search resources, names or URLs…"
            />
            <kbd>Ctrl K</kbd>
          </form>
          <div className="row right">
            <button className="bare mode" onClick={() => navigate('sql')}>
              <Terminal />
              SQL Mode
            </button>
            <button
              className="bare desktop"
              aria-label="Import catalog"
              title="Import SQLite"
              onClick={c.choose}
            >
              <ArrowUpFromLine />
            </button>
            <button className="bare" title="Toggle theme" aria-label="Toggle theme" onClick={toggle}>
              {themeIcon}
            </button>
            <button className="bare desktop" aria-label="Settings" onClick={() => navigate('settings')}>
              <Settings2 />
            </button>
          </div>
        </div>
        <div className="body">
          {drawer && <button className="scrim" aria-label="Close navigation" onClick={() => menu(false)} />}
          <nav className={drawer ? 'open' : ''} aria-label="Explorer">
            <div className="row mobile">
              <b>Explorer</b>
              <button className="right bare" aria-label="Hide menu" onClick={() => menu(false)}>
                <X />
              </button>
            </div>
            {sections.map(([group, items]) => (
              <div key={group}>
                <h3>{group}</h3>
                {items.map((p) => {
                  const item = pages[p]
                  return (
                    <button
                      className={'nav-item ' + p}
                      key={p}
                      aria-current={page === p ? 'page' : undefined}
                      onClick={() => navigate(p)}
                    >
                      <item.icon />
                      {isModule(p) ? (
                        <>
                          <b>{p}</b>
                          <span>{item.title}</span>
                        </>
                      ) : (
                        item.title
                      )}
                    </button>
                  )
                })}
              </div>
            ))}
            <div className="nav-end">
              <button
                className="nav-item"
                aria-current={page === 'settings' ? 'page' : undefined}
                onClick={() => navigate('settings')}
              >
                <Settings2 />
                Settings <small className="right">v0.2.0</small>
              </button>
            </div>
          </nav>
          <div className="center">
            <div className="tabs" ref={tabRef} role="navigation" aria-label="Workspace tabs">
              {(tabs.includes(activeTab) ? tabs : [...tabs, activeTab]).map((p) => {
                const item = pages[p]
                return (
                  <button
                    key={p}
                    aria-current={p === activeTab ? 'page' : undefined}
                    onClick={() => navigate(p)}
                  >
                    <item.icon />
                    {item.tab}
                  </button>
                )
              })}
            </div>
            <main ref={main}>
              <div className="content">
                {page === 'dashboard' && (
                  <Dashboard
                    navigate={navigate}
                    dark={dark}
                    charts={model}
                    logs={logs}
                    runs={runs}
                    open={open}
                  />
                )}
                {page !== 'dashboard' && page !== 'charts' && (
                  <div className="heading row">
                    <h1>{page === 'database' ? 'Data Explorer' : pages[page].tab}</h1>
                    {page === 'sql' && (
                      <button disabled>
                        <LockKeyhole />
                        Agent Mode · Coming soon
                      </button>
                    )}
                  </div>
                )}
                <div hidden={page !== 'sql'}>
                  <Editor key={c.version} />
                </div>
                <div hidden={page !== 'charts'}>
                  <Workbench model={model} dark={dark} visible={page === 'charts'} />
                </div>
                {['database', 'people', 'papers', 'projects', 'releases'].includes(page) || isModule(page) ? (
                  <Explorer
                    key={visit + '-' + c.version}
                    page={page}
                    navigate={navigate}
                    owner={isModule(page) ? page : ''}
                    initial={term}
                  />
                ) : null}
                {(page === 'history' || page === 'jobs') && (
                  <RuntimePage model={runs} jobs={page === 'jobs'} selected={selected} open={open} />
                )}
                {page === 'settings' && (
                  <div className="box details">
                    <h2>Appearance</h2>
                    <button onClick={toggle}>
                      {themeIcon}Switch to {dark ? 'light' : 'dark'} theme
                    </button>
                    {lastModule && (
                      <button onClick={() => navigate(lastModule)}>Last module · {lastModule}</button>
                    )}
                    <h2>Data source</h2>
                    <Badge />
                    <ImportButtons />
                    <p>
                      Use a public DSH Quant catalog only. Files, SQL history and saved snippets stay in
                      memory for this connection. Theme and last module are saved on this device.
                    </p>
                    <h2>Research mode</h2>
                    <p>SQL Mode · read-only</p>
                    <button disabled>Agent Mode · Coming soon</button>
                    <p>Runtime connector unavailable</p>
                  </div>
                )}
              </div>
            </main>
            {panel && (
              <section className="activity-panel">
                <div className="row block">
                  <button aria-pressed={!errorsOnly} onClick={() => filter(false)}>
                    Execution logs
                  </button>
                  <button aria-pressed={errorsOnly} onClick={() => filter(true)}>
                    Errors ({errors.length})
                  </button>
                  <button className="bare right" onClick={() => open()}>
                    Demo History · {runs.runs.length} runs
                  </button>
                </div>
                <LogRows logs={errorsOnly ? errors : logs} />
                {errorsOnly && !errors.length && <p className="block">No errors</p>}
              </section>
            )}
          </div>
        </div>
        <footer>
          <button className="bare" aria-expanded={panel} onClick={() => expand(!panel)}>
            <PanelBottom />
            Activity {panel ? <ChevronDown /> : <ChevronUp />}
          </button>
          <span>{c.loading ? 'Loading…' : 'Idle'}</span>
          <button
            className="bare"
            onClick={() => {
              filter(true)
              expand(true)
            }}
          >
            {errors.length} errors
          </button>
          <button className="bare right" onClick={() => navigate('database')}>
            <Database />
            <Badge />
          </button>
          <button className="bare runtime-status" onClick={() => navigate('jobs')}>
            <PlugZap />
            Runtime connector unavailable
          </button>
        </footer>
      </div>
    </Context.Provider>
  )
}
