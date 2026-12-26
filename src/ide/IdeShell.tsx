import { useEffect, useMemo, useState, type ComponentType } from 'react'
import { DEMO_RUNS, MODULES, RESOURCES, runSnapshotQuery, type CatalogResource, type ModuleKey, type QueryRecord } from './catalog'
import { fetchCatalogSnapshot, type CatalogSnapshot, type CatalogContribution, type CatalogModuleRelease } from './catalog-api'
import './ide.css'

type Page = 'overview' | 'database' | 'sql' | 'cron' | 'history' | 'charts' | 'papers' | 'contributors' | 'releases' | ModuleKey
type Props = { ChartWorkbench: ComponentType }

const MODULE_PAGE: Record<ModuleKey, string> = {
  PDAT: 'Data Explorer',
  PAAT: 'Alpha Lab',
  PCPT: 'Model Lab',
  PRT: 'Risk Lab',
  PET: 'Execution Lab',
}

function Status({ children, tone = 'neutral' }: { children: string; tone?: 'success' | 'warning' | 'neutral' }) {
  return <span className={`ide-status ${tone}`}>{children}</span>
}

function Icon({ children }: { children: string }) {
  return <span className="ide-icon" aria-hidden="true">{children}</span>
}

function ResourceCard({ resource, onSelect }: { resource: CatalogResource; onSelect: (resource: CatalogResource) => void }) {
  return (
    <button className="resource-card" onClick={() => onSelect(resource)}>
      <div className="resource-card-top">
        <span className="resource-category">{resource.category}</span>
        <Status tone={resource.status === 'Public SDK' ? 'success' : resource.status === 'Discovery only' ? 'warning' : 'neutral'}>{resource.status}</Status>
      </div>
      <strong>{resource.name}</strong>
      <p>{resource.description}</p>
      <div className="resource-card-bottom">
        <span className="module-chip">{resource.module}</span>
        <span>{resource.links.length} link{resource.links.length === 1 ? '' : 's'} ↗</span>
      </div>
    </button>
  )
}

function ResourceDetail({ resource, onClose }: { resource: CatalogResource; onClose: () => void }) {
  return (
    <div className="detail-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
      <aside className="resource-detail">
        <div className="detail-head">
          <div><span className="resource-category">{resource.module} / {resource.category}</span><h2>{resource.name}</h2></div>
          <button className="icon-button" onClick={onClose} aria-label="Close">×</button>
        </div>
        <Status tone={resource.status === 'Public SDK' ? 'success' : resource.status === 'Discovery only' ? 'warning' : 'neutral'}>{resource.status}</Status>
        <p className="detail-description">{resource.description}</p>
        <h3>Websites & references</h3>
        {resource.links.map(link => (
          <a className="detail-link" href={link.url} target="_blank" rel="noreferrer" key={link.url}>
            <span><strong>{link.label}</strong><small>{link.type}</small></span><span>↗</span>
          </a>
        ))}
        <div className="detail-note">Catalog snapshot record. A listing does not imply runtime integration, license approval or data redistribution rights.</div>
      </aside>
    </div>
  )
}

function SqlWorkspace({ resources, contributions }: { resources: CatalogResource[]; contributions: CatalogContribution[] }) {
  const [sql, setSql] = useState("SELECT *\nFROM resources\nWHERE module_key = 'PDAT'\nORDER BY name;")
  const [result, setResult] = useState<{ columns: string[]; rows: QueryRecord[]; message?: string } | null>(null)
  const [error, setError] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const run = () => {
    try {
      const next = runSnapshotQuery(sql, resources, contributions as unknown as Record<string, unknown>[])
      setResult(next); setError('')
      setHistory(prev => [sql, ...prev.filter(x => x !== sql)].slice(0, 8))
    } catch (e) {
      setError((e as Error).message); setResult(null)
    }
  }
  const examples = [
    { label: 'PDAT resources', sql: "SELECT * FROM resources WHERE module_key = 'PDAT' ORDER BY name;" },
    { label: 'PAAT research', sql: "SELECT * FROM resources WHERE module_key = 'PAAT' ORDER BY name;" },
    { label: 'Risk candidates', sql: "SELECT * FROM resources WHERE module_key = 'PRT' ORDER BY name;" },
    { label: 'Search volume', sql: "SELECT * FROM resources WHERE name LIKE '%volume%';" },
  ]
  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="eyebrow">DATABASE / QUERY WORKSPACE</div><h1>SQL Explorer</h1><p>Read-only queries against the bundled public resource snapshot.</p></div><Status tone="warning">Snapshot mode</Status></div>
      <div className="notice notice-warn"><strong>Not a live SQLite connection.</strong> This v0.2.0 preview runs a constrained, read-only SELECT subset against the bundled resource snapshot. Local SQLite file import and full SQL execution are planned for the next database milestone.</div>
      <div className="sql-examples">{examples.map(item => <button key={item.label} onClick={() => { setSql(item.sql); setError(''); }}>{item.label}</button>)}</div>
      <div className="sql-editor">
        <div className="editor-toolbar"><span><i className="live-dot" /> SQL · READ ONLY</span><div><button className="button button-quiet" onClick={() => { setSql(''); setResult(null); setError(''); }}>Clear</button><button className="button button-primary" onClick={run}>▶ Run query</button></div></div>
        <textarea spellCheck={false} value={sql} onChange={e => setSql(e.target.value)} aria-label="SQL query editor" />
      </div>
      {error && <div className="notice notice-error">{error}</div>}
      {result && <section className="panel">
        <div className="panel-heading"><div><h3>Query Results</h3><p>{result.rows.length} rows returned</p></div><Status tone="success">Executed</Status></div>
        <div className="table-scroll"><table><thead><tr>{result.columns.map(col => <th key={col}>{col}</th>)}</tr></thead><tbody>{result.rows.map((row,i)=><tr key={row.name+i}><td>{row.name}</td><td><span className="module-chip">{row.module_key}</span></td><td>{row.category}</td><td>{row.status}</td><td className="url-cell">{row.url}</td></tr>)}</tbody></table></div>
        <p className="result-footnote">{result.message}</p>
      </section>}
      {history.length > 0 && <section className="panel"><div className="panel-heading"><h3>Session Query History</h3><span className="muted">{history.length} recent</span></div>{history.map((item,i)=><button className="history-query" key={item+i} onClick={()=>setSql(item)}><code>{item.replace(/\s+/g,' ')}</code><span>Load ↗</span></button>)}</section>}
    </div>
  )
}

function DatabaseExplorer({ resources, onSelect }: { resources: CatalogResource[]; onSelect: (resource: CatalogResource) => void }) {
  const [filter, setFilter] = useState<ModuleKey | 'ALL'>('ALL')
  const [query, setQuery] = useState('')
  const filteredResources = useMemo(() => resources.filter(r => (filter === 'ALL' || r.module === filter || r.modules?.includes(filter)) && (r.name + ' ' + r.category + ' ' + r.description + ' ' + r.links.map(l=>l.url).join(' ')).toLowerCase().includes(query.toLowerCase())), [resources, filter, query])
  return (
    <div className="page-stack">
      <div className="page-heading"><div><div className="eyebrow">RESOURCE REGISTRY</div><h1>Database Explorer</h1><p>Browse public data sources, papers, repositories and documentation by module.</p></div><Status tone="success">DSH Quant catalog</Status></div>
      <div className="stats-grid compact-stats">
        <div className="stat-card"><span>Resources</span><strong>{resources.length}</strong></div>
        <div className="stat-card"><span>Modules</span><strong>5</strong></div>
        <div className="stat-card"><span>Public links</span><strong>{resources.reduce((n,r)=>n+r.links.length,0)}</strong></div>
        <div className="stat-card"><span>Risk candidates</span><strong>{resources.filter(r=>r.module==='PRT'||r.modules?.includes('PRT')).length}</strong></div>
      </div>
      <div className="filter-row">
        <div className="search-field"><span>⌕</span><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search resources, websites, papers..." /></div>
        <select value={filter} onChange={e=>setFilter(e.target.value as ModuleKey|'ALL')} aria-label="Filter module"><option value="ALL">All modules</option>{MODULES.map(m=><option key={m.key} value={m.key}>{m.key} · {m.name}</option>)}</select>
      </div>
      <div className="resource-grid">{filteredResources.map(r=><ResourceCard key={r.id} resource={r} onSelect={onSelect}/>)}</div>
      {filteredResources.length===0 && <div className="empty-state">No resources match this search.</div>}
    </div>
  )
}

function ModulePage({ moduleKey, resources, onSelect }: { moduleKey: ModuleKey; resources: CatalogResource[]; onSelect: (resource: CatalogResource) => void }) {
  const module = MODULES.find(m=>m.key===moduleKey)!
  const moduleResources = resources.filter(r=>r.module===moduleKey || r.modules?.includes(moduleKey))
  return <div className="page-stack">
    <div className="module-hero"><div className="module-symbol">{module.icon}</div><div><div className="eyebrow">{module.key} / QUANT MODULE</div><h1>{module.name}</h1><p>{module.description}</p></div></div>
    <div className="module-overview"><div><span>Catalog resources</span><strong>{moduleResources.length}</strong></div><div><span>Module key</span><strong>{module.key}</strong></div><div><span>Runtime status</span><strong className="muted-value">Not connected</strong></div></div>
    <div className="section-heading"><h2>Registered resources</h2><span>{moduleResources.length} records from DSH Quant catalog</span></div>
    {moduleResources.length ? <div className="resource-grid">{moduleResources.map(r=><ResourceCard key={r.id} resource={r} onSelect={onSelect}/>)}</div> : <div className="empty-state">No public resources registered for this module in the current snapshot. New discoveries can be added through the DSH Quant resource contribution workflow.</div>}
    <div className="notice">Module navigation is available now. Live tool invocation requires a verified DSH Runtime connection and is not simulated in this workspace.</div>
  </div>
}

function RegistryTable({title,rows,columns}:{title:string;rows:Record<string,unknown>[];columns:string[]}) {
  const [search,setSearch]=useState('')
  const filtered=rows.filter(row=>Object.values(row).join(' ').toLowerCase().includes(search.toLowerCase()))
  return <div className="page-stack"><div className="page-heading"><div><div className="eyebrow">DSH QUANT / DATABASE REGISTRY</div><h1>{title}</h1><p>Automatically synchronized from the canonical DSH Quant database export.</p></div><span className="ide-status success">DB SYNC</span></div><div className="search-field"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={'Search '+title.toLowerCase()+'...'}/></div><section className="panel"><div className="panel-heading"><h3>{filtered.length} records</h3></div><div className="table-scroll"><table><thead><tr>{columns.map(col=><th key={col}>{col.replaceAll('_',' ').toUpperCase()}</th>)}</tr></thead><tbody>{filtered.map((row,i)=><tr key={String(row.contribution_id??row.module_key??row.title??i)}>{columns.map(col=><td key={col}>{String(row[col]??'')}</td>)}</tr>)}</tbody></table></div>{!filtered.length&&<div className="empty-state">No records found in the current catalog snapshot.</div>}</section></div>
}
export default function IdeShell({ ChartWorkbench }: Props) {
  const [page, setPage] = useState<Page>('overview')
  const [resources,setResources]=useState<CatalogResource[]>(RESOURCES)
  const [contributions,setContributions]=useState<CatalogContribution[]>([])
  const [moduleReleases,setModuleReleases]=useState<CatalogModuleRelease[]>([])
  const [catalogSnapshot,setCatalogSnapshot]=useState<CatalogSnapshot|null>(null)
  const [catalogState,setCatalogState]=useState<'loading'|'live'|'fallback'>('loading')
  const [catalogError,setCatalogError]=useState('')
  const [lastSync,setLastSync]=useState('')
  const [resources,setResources]=useState<CatalogResource[]>(RESOURCES)
  const [contributions,setContributions]=useState<CatalogContribution[]>([])
  const [moduleReleases,setModuleReleases]=useState<CatalogModuleRelease[]>([])
  const [catalogSnapshot,setCatalogSnapshot]=useState<CatalogSnapshot|null>(null)
  const [catalogState,setCatalogState]=useState<'loading'|'live'|'fallback'>('loading')
  const [catalogError,setCatalogError]=useState('')
  const [lastSync,setLastSync]=useState('')
  const [resources, setResources] = useState<CatalogResource[]>(RESOURCES)
  const [contributions, setContributions] = useState<CatalogContribution[]>([])
  const [moduleReleases, setModuleReleases] = useState<CatalogModuleRelease[]>([])
  const [catalogSnapshot, setCatalogSnapshot] = useState<CatalogSnapshot | null>(null)
  const [catalogState, setCatalogState] = useState<'loading'|'live'|'fallback'>('loading')
  const [catalogError, setCatalogError] = useState('')
  const [lastSync, setLastSync] = useState('')
  const [selected, setSelected] = useState<CatalogResource | null>(null)
  const [globalSearch, setGlobalSearch] = useState('')
  const paperRows = resources.filter(r=>r.publication).map(r=>({title:r.publication!.title,authors:r.publication!.authors,year:r.publication!.year,module:r.modules?.join(', ')??r.module,ssrn:r.publication!.ssrn,url:r.links.find(l=>l.type==='Paper')?.url??''}))
  const contributionRows = contributions as unknown as Record<string,unknown>[]
  const releaseRows = moduleReleases as unknown as Record<string,unknown>[]
  const paperRows = resources.filter(r=>r.publication).map(r=>({title:r.publication!.title,authors:r.publication!.authors,year:r.publication!.year,module:r.modules?.join(', ')??r.module,ssrn:r.publication!.ssrn,url:r.links.find(l=>l.type==='Paper')?.url??''}))
  const contributionRows = contributions as unknown as Record<string,unknown>[]
  const releaseRows = moduleReleases as unknown as Record<string,unknown>[]
  const paperRows = resources.filter(r => r.publication).map(r => ({ title: r.publication!.title, authors: r.publication!.authors, year: r.publication!.year, module: r.modules?.join(', ') ?? r.module, ssrn: r.publication!.ssrn, url: r.links.find(l => l.type === 'Paper')?.url ?? '' }))
  const contributionRows = contributions as unknown as Record<string, unknown>[]
  const releaseRows = moduleReleases as unknown as Record<string, unknown>[]
  const [theme, setTheme] = useState<'light'|'dark'>(() => (localStorage.getItem('dsh-quant-theme') as 'light'|'dark') || 'light')
  const [mobileNav, setMobileNav] = useState(false)
  useEffect(() => {
    let active = true
    const sync = async () => {
      try {
        const data = await fetchCatalogSnapshot()
        if (!active) return
        setCatalogSnapshot(data)
        setResources(data.resources)
        setContributions(data.contributions)
        setModuleReleases(data.module_releases)
        setCatalogState('live')
        setCatalogError('')
        setLastSync(new Date().toLocaleTimeString())
      } catch (error) {
        if (active) {
          setCatalogError((error as Error).message)
          setCatalogState('fallback')
        }
      }
    }
    void sync()
    const timer = window.setInterval(() => { if (active) void sync() }, 5 * 60 * 1000)
    return () => { active = false; window.clearInterval(timer) }
  }, [])
  useEffect(()=>{let active=true;const sync=async()=>{try{const data=await fetchCatalogSnapshot();if(!active)return;setCatalogSnapshot(data);setResources(data.resources);setContributions(data.contributions);setModuleReleases(data.module_releases);setCatalogState('live');setCatalogError('');setLastSync(new Date().toLocaleTimeString())}catch(error){if(active){setCatalogError((error as Error).message);setCatalogState('fallback')}}};void sync();const timer=window.setInterval(()=>{if(active)void sync()},5*60*1000);return()=>{active=false;window.clearInterval(timer)}},[])
  const paperRows=resources.filter(r=>r.publication).map(r=>({title:r.publication!.title,authors:r.publication!.authors,year:r.publication!.year,module:r.modules?.join(', ')??r.module,ssrn:r.publication!.ssrn,url:r.links.find(l=>l.type==='Paper')?.url??''}))
  const contributionRows=contributions as unknown as Record<string,unknown>[]
  const releaseRows=moduleReleases as unknown as Record<string,unknown>[]
  useEffect(()=>{let active=true;const sync=async()=>{try{const data=await fetchCatalogSnapshot();if(!active)return;setCatalogSnapshot(data);setResources(data.resources);setContributions(data.contributions);setModuleReleases(data.module_releases);setCatalogState('live');setCatalogError('');setLastSync(new Date().toLocaleTimeString())}catch(error){if(active){setCatalogError((error as Error).message);setCatalogState('fallback')}}};void sync();const timer=window.setInterval(()=>{if(active)void sync()},5*60*1000);return()=>{active=false;window.clearInterval(timer)}},[])
  const paperRows=resources.filter(r=>r.publication).map(r=>({title:r.publication!.title,authors:r.publication!.authors,year:r.publication!.year,module:r.modules?.join(', ')??r.module,ssrn:r.publication!.ssrn,url:r.links.find(l=>l.type==='Paper')?.url??''}))
  const contributionRows=contributions as unknown as Record<string,unknown>[]
  const releaseRows=moduleReleases as unknown as Record<string,unknown>[]
  const setThemeMode = (next: 'light'|'dark') => { setTheme(next); localStorage.setItem('dsh-quant-theme', next) }
  const title = page === 'overview' ? 'Overview' : page === 'database' ? 'Database Explorer' : page === 'sql' ? 'SQL Explorer' : page === 'cron' ? 'Cron Jobs' : page === 'history' ? 'Run History' : page === 'charts' ? 'Chart Workbench' : page === 'papers' ? 'Research Papers' : page === 'contributors' ? 'Contributors' : page === 'releases' ? 'Module Releases' : MODULE_PAGE[page]
  const go = (next: Page) => { setPage(next); setMobileNav(false); setGlobalSearch('') }
  const matches = globalSearch.trim() ? RESOURCES.filter(r=>(r.name+' '+r.description+' '+r.category).toLowerCase().includes(globalSearch.toLowerCase())) : []
  return (
    <div className={`ide-shell theme-${theme}`}>
      <header className="ide-topbar">
        <button className="brand" onClick={()=>go('overview')}><span className="brand-mark">◉</span><span>DSH <b>QUANT</b><small>RESEARCH IDE</small></span></button>
        <button className="mobile-menu" onClick={()=>setMobileNav(!mobileNav)}>☰</button>
        <div className="topbar-search"><span>⌕</span><input value={globalSearch} onChange={e=>setGlobalSearch(e.target.value)} placeholder="Search resources, papers, providers..." />{globalSearch&&<button onClick={()=>setGlobalSearch('')}>×</button>}
          {matches.length>0&&<div className="search-popover">{matches.slice(0,7).map(r=><button key={r.id} onClick={()=>{setSelected(r);setGlobalSearch('')}}><span><strong>{r.name}</strong><small>{r.module} · {r.category}</small></span><span>↗</span></button>)}</div>}
        </div>
        <div className="topbar-actions"><span className="snapshot-label"><i className="status-dot"/> {catalogState === 'live' ? 'LIVE DSH CATALOG' : catalogState === 'loading' ? 'SYNCING CATALOG' : 'FALLBACK SNAPSHOT'}</span><button className="theme-toggle" onClick={()=>setThemeMode(theme==='light'?'dark':'light')}>{theme==='light'?'◐ Dark':'☼ Light'}</button></div>
      </header>
      <div className="ide-body">
        <aside className={`ide-sidebar ${mobileNav?'mobile-open':''}`}>
          <div className="sidebar-scroll">
            <div className="nav-label">WORKSPACE</div>
            <button className={page==='overview'?'nav-item active':'nav-item'} onClick={()=>go('overview')}><Icon>⌂</Icon>Overview</button>
            <div className="nav-label">QUANT MODULES</div>
            {MODULES.map(m=><button key={m.key} className={page===m.key?'nav-item active':'nav-item'} onClick={()=>go(m.key)}><Icon>{m.icon}</Icon><span>{m.key}</span><small>{m.name}</small></button>)}
            <div className="nav-label">DATABASE</div>
            <button className={page==='database'?'nav-item active':'nav-item'} onClick={()=>go('database')}><Icon>▤</Icon>Resource Explorer</button>
            <button className={page==='sql'?'nav-item active':'nav-item'} onClick={()=>go('sql')}><Icon>⌘</Icon>SQL Workspace</button><button className={page==='papers'?'nav-item active':'nav-item'} onClick={()=>go('papers')}><Icon>▧</Icon>Research Papers</button><button className={page==='contributors'?'nav-item active':'nav-item'} onClick={()=>go('contributors')}><Icon>♙</Icon>Contributors</button><button className={page==='releases'?'nav-item active':'nav-item'} onClick={()=>go('releases')}><Icon>◷</Icon>Module Releases</button><button className={page==='papers'?'nav-item active':'nav-item'} onClick={()=>go('papers')}><Icon>▧</Icon>Research Papers</button><button className={page==='contributors'?'nav-item active':'nav-item'} onClick={()=>go('contributors')}><Icon>♙</Icon>Contributors</button><button className={page==='releases'?'nav-item active':'nav-item'} onClick={()=>go('releases')}><Icon>◷</Icon>Module Releases</button>
            <div className="nav-label">WORKSPACE</div>
            <button className={page==='charts'?'nav-item active':'nav-item'} onClick={()=>go('charts')}><Icon>▥</Icon>Charts & Reports</button>
            <div className="nav-label">SCHEDULER</div>
            <button className={page==='cron'?'nav-item active':'nav-item'} onClick={()=>go('cron')}><Icon>◷</Icon>Cron Jobs</button>
            <button className={page==='history'?'nav-item active':'nav-item'} onClick={()=>go('history')}><Icon>↺</Icon>Run History</button>
          </div>
          <div className="sidebar-footer"><span className="avatar">DQ</span><span><strong>DSH Quant</strong><small>Catalog sync · v0.2.1</small></span><span className="footer-dot"/></div>
        </aside>
        <main className="ide-main">
          <div className="breadcrumbs"><span>Workspace</span><b>/</b><strong>{title}</strong></div>
          {page==='overview'&&<div className="page-stack">
            <div className="welcome-row"><div><div className="eyebrow">QUANTITATIVE RESEARCH ENVIRONMENT</div><h1>Research workspace<span className="orange">.</span></h1><p>Explore the canonical DSH Quant database, research resources and five quantitative modules.</p></div><Status tone={catalogState==='live'?'success':'warning'}>{catalogState==='live'?'Live DSH Catalog':catalogState==='loading'?'Syncing catalog':'Fallback snapshot'}</Status></div>{catalogError&&<div className="notice notice-warn">Catalog sync failed: {catalogError}. Showing bundled fallback data.</div>}
            <div className="stats-grid"><div className="stat-card"><span>Quant tools</span><strong>59</strong><small>From current plugin manifest</small></div><div className="stat-card"><span>Modules</span><strong>05</strong><small>PDAT → PET</small></div><div className="stat-card"><span>Resource records</span><strong>{catalogSnapshot?.summary.resource_items??resources.length}</strong><small>{catalogSnapshot?'Canonical SQLite export':'Fallback snapshot'}</small></div><div className="stat-card"><span>Contributions</span><strong>{catalogSnapshot?.summary.contributions??contributions.length}</strong><small>Recorded PR history</small></div></div>
            <div className="section-heading"><h2>Research modules</h2><span>SELECT A WORKSPACE ↗</span></div>
            <div className="module-grid">{MODULES.map(m=><button className="module-card" key={m.key} onClick={()=>go(m.key)}><div className="module-card-top"><span className="module-icon">{m.icon}</span><span className="module-code">{m.key}</span></div><h3>{m.name}</h3><p>{m.description}</p><span className="module-open">Open workspace ↗</span></button>)}</div>
            <div className="two-col">
              <section className="panel"><div className="panel-heading"><div><h3>Public resource registry</h3><p>Websites, repositories, papers and APIs</p></div><button className="text-button" onClick={()=>go('database')}>Explore all ↗</button></div>
                {resources.slice(0,5).map(r=><button className="registry-row" key={r.id} onClick={()=>setSelected(r)}><span className="registry-dot">{r.module.slice(0,1)}</span><span><strong>{r.name}</strong><small>{r.modules?.join(' · ')??r.module} · {r.category}</small></span><span>↗</span></button>)}
              </section>
              <section className="panel"><div className="panel-heading"><div><h3>Scheduler activity</h3><p>Illustrative sample history only</p></div><Status tone="warning">Demo</Status></div>
                {DEMO_RUNS.map(run=><div className="activity-row" key={run.id}><span className={`activity-state ${run.status.toLowerCase()}`}/><span><strong>{run.task}</strong><small>{run.module} · {run.schedule}</small></span><Status tone={run.status==='Success'?'success':'warning'}>{run.status}</Status></div>)}
              </section>
            </div>
          </div>}
          {MODULES.some(m=>m.key===page)&&<ModulePage moduleKey={page as ModuleKey} resources={resources} onSelect={setSelected}/>}
          {page==='database'&&<DatabaseExplorer resources={resources} onSelect={setSelected}/>}
          {page==='sql'&&<SqlWorkspace resources={resources} contributions={contributions}/>}
          {page==='charts'&&<div className="chart-workbench"><ChartWorkbench/></div>}
          {page==='papers'&&<RegistryTable title="Research Papers" rows={paperRows} columns={['title','authors','year','module','ssrn','url']}/>}
          {page==='contributors'&&<RegistryTable title="Contributors" rows={contributionRows} columns={['contributor_login','pull_request_number','contribution_title','modules','target_release','contribution_status','merged_at','pull_request_url']}/>}
          {page==='releases'&&<RegistryTable title="Module Releases" rows={releaseRows} columns={['module_key','module_name','version','release_status','source_pr_url','ci_run_url','merged_at','published_at']}/>}
{page==='papers'&&<RegistryTable title="Research Papers" rows={paperRows} columns={['title','authors','year','module','ssrn','url']}/>}{page==='contributors'&&<RegistryTable title="Contributors" rows={contributionRows} columns={['contributor_login','pull_request_number','contribution_title','modules','target_release','contribution_status','merged_at','pull_request_url']}/>}{page==='releases'&&<RegistryTable title="Module Releases" rows={releaseRows} columns={['module_key','module_name','version','release_status','source_pr_url','ci_run_url','merged_at','published_at']}/>}{page==='papers'&&<RegistryTable title="Research Papers" rows={paperRows} columns={['title','authors','year','module','ssrn','url']}/ >}{page==='contributors'&&<RegistryTable title="Contributors" rows={contributionRows} columns={['contributor_login','pull_request_number','contribution_title','modules','target_release','contribution_status','merged_at','pull_request_url']}/ >}{page==='releases'&&<RegistryTable title="Module Releases" rows={releaseRows} columns={['module_key','module_name','version','release_status','source_pr_url','ci_run_url','merged_at','published_at']}/ >}
          {page==='cron'&&<div className="page-stack"><div className="page-heading"><div><div className="eyebrow">SCHEDULER / JOB DEFINITIONS</div><h1>Cron Jobs</h1><p>Review scheduled research workflows.</p></div><Status tone="warning">Runtime unavailable</Status></div><div className="notice notice-warn"><strong>Scheduler not connected.</strong> These are illustrative examples only. The browser does not run background jobs; connect a verified DSH Runtime scheduler to view real jobs.</div><section className="panel"><div className="panel-heading"><h3>Example job schedule</h3><Status tone="warning">Demo data</Status></div>{DEMO_RUNS.map(r=><div className="job-row" key={r.id}><div><strong>{r.task}</strong><small>{r.module} · {r.id}</small></div><span>{r.schedule}</span><Status tone="warning">Sample</Status></div>)}</section></div>}
          {page==='history'&&<div className="page-stack"><div className="page-heading"><div><div className="eyebrow">SCHEDULER / EXECUTION LOG</div><h1>Run History</h1><p>Inspect task outcomes and research execution records.</p></div><Status tone="warning">Sample history</Status></div><div className="notice notice-warn">Runtime connector unavailable. All rows below are demonstration fixtures, not actual executions.</div><section className="panel"><div className="table-scroll"><table><thead><tr><th>Run ID</th><th>Task</th><th>Module</th><th>Last run</th><th>Status</th></tr></thead><tbody>{DEMO_RUNS.map(r=><tr key={r.id}><td><code>{r.id}</code></td><td>{r.task}</td><td>{r.module}</td><td>{r.lastRun}</td><td><Status tone={r.status==='Success'?'success':'warning'}>{r.status}</Status></td></tr>)}</tbody></table></div></section></div>}
        </main>
      </div>
      <footer className="ide-statusbar"><span><i className="status-dot"/> UI READY</span><span>CATALOG: DSH QUANT MASTER</span><span>RUNTIME: NOT CONNECTED</span><span>DSH QUANT IDE · 0.2.1</span></footer>
      {selected&&<ResourceDetail resource={selected} onClose={()=>setSelected(null)}/>}
    </div>
  )
}
