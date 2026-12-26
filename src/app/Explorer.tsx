import { useEffect, useState } from 'react'
import { Search, ChevronLeft, ChevronRight, Table2, Eye, KeyRound } from 'lucide-react'
import { keys, message, type Module, type Grid } from '../database/types'
import { preview, pageSize, type Filters } from '../database/browse'
import { useCatalog, Connect, Badge, ImportButtons } from './catalog'
import { DataGrid } from './Grid'
import { modules, type Page } from './config'
import { registry, manifestUrl } from '../runtime/adapters'

const targets: Partial<Record<Page, string[]>> = {
  papers: ['research_publication', 'v_module_research_papers'],
  people: ['v_contribution_history', 'contribution_record'],
  releases: ['module_release', 'v_module_release_status'],
  projects: ['catalog_item', 'v_module_catalog'],
}
export function Explorer({
  page,
  initial = '',
  owner = '',
  navigate,
}: {
  page: Page
  initial?: string
  owner?: Module | ''
  navigate: (p: Page) => void
}) {
  const { query, schema, connected, name } = useCatalog()
  const target = targets[page]
  const first = (target ?? ['catalog_item', 'v_module_catalog']).find((t) => schema.some((r) => r.name === t))
  const [selectedTable, setTable] = useState<string>()
  const table = selectedTable ?? first ?? (target ? target[0] : schema[0]?.name)
  const rel = schema.find((r) => r.name === table)
  const [filters, set] = useState<Filters>({ search: initial, module: owner, sort: -1, desc: false, page: 0 })
  const [result, show] = useState<{ grid: Grid; count: number }>()
  const [error, fail] = useState('')
  const change = (next: Partial<Filters>) => set((v) => ({ ...v, page: 0, ...next }))
  useEffect(() => {
    if (!rel) return
    let live = true
    show(undefined)
    fail('')
    const timer = setTimeout(async () => {
      try {
        const q = preview(schema, rel, filters)
        const [grid, n] = await Promise.all([query(q.sql, q.params), query(q.count, q.params)])
        if (live) show({ grid, count: Number(n.rows[0][0]) })
      } catch (e) {
        if (live) fail(message(e))
      }
    }, 130)
    return () => {
      live = false
      clearTimeout(timer)
    }
  }, [query, rel, schema, filters])
  const module = owner ? modules[owner] : null
  return (
    <>
      {module && (
        <section className={'box module-header ' + owner}>
          <div className="row">
            <span className="symbol">
              <module.icon />
            </span>
            <div>
              <h2>
                {owner} · {module.title}
              </h2>
              <p>{module.about}</p>
            </div>
          </div>
          <div className="row">
            <span>Manifest tools</span>
            {module.tools
              .filter((t) => registry.listTools().includes(t))
              .map((t) => (
                <a className="tag" href={manifestUrl} key={t} target="_blank" rel="noreferrer">
                  {t}
                </a>
              ))}
          </div>
        </section>
      )}
      {!connected ? (
        <Connect />
      ) : (
        <>
          <div className="row source">
            <Badge />
            <small>{name}</small>
            <div className="right">
              <ImportButtons />
            </div>
          </div>
          <div className="browser">
            {!target && !owner && (
              <div className="box schema">
                {(['table', 'view'] as const).map((kind) => (
                  <div key={kind}>
                    <h3>{kind}s</h3>
                    {schema
                      .filter((t) => t.type === kind)
                      .map((t) => (
                        <button
                          key={t.name}
                          aria-pressed={t === rel}
                          onClick={() => {
                            setTable(t.name)
                            change({ search: '', module: '', sort: -1, desc: false })
                          }}
                        >
                          {kind === 'view' ? <Eye /> : <Table2 />}
                          <span>{t.name}</span>
                          <small>{t.count ?? '?'}</small>
                        </button>
                      ))}
                  </div>
                ))}
              </div>
            )}
            <section className="box relation">
              {!rel ? (
                <p className="notice">Missing {table}. Load a newer DSH catalog or open another table.</p>
              ) : (
                <>
                  <div className="row block">
                    <h2>{table}</h2>
                    <small>{rel.count ?? '—'} rows</small>
                    {(owner || target) && (
                      <button className="right" onClick={() => navigate('database')}>
                        All tables
                      </button>
                    )}
                  </div>
                  {page === 'projects' && (
                    <p className="block">
                      Catalog resources and repositories. Local project workspaces are planned.
                    </p>
                  )}
                  <div className="row block">
                    <label className="search">
                      <Search />
                      <input
                        type="search"
                        aria-label="Filter rows"
                        placeholder="Filter names, URLs or values"
                        value={filters.search}
                        onChange={(e) => change({ search: e.target.value })}
                      />
                    </label>
                    <select
                      aria-label="Filter by module"
                      value={filters.module}
                      disabled={!!owner}
                      onChange={(e) => change({ module: e.target.value as Module | '' })}
                    >
                      <option value="">All modules</option>
                      {keys.map((k) => (
                        <option key={k}>{k}</option>
                      ))}
                    </select>
                  </div>
                  <details className="columns">
                    <summary>
                      Columns ({rel.columns.length}) & indexes ({rel.indexes.length})
                    </summary>
                    <div className="row">
                      {rel.columns.map((c) => (
                        <code key={c.name}>
                          {!!c.pk && <KeyRound />}
                          {c.name} · {c.type}
                        </code>
                      ))}
                    </div>
                    {rel.indexes.map((i) => (
                      <p key={i}>{i}</p>
                    ))}
                  </details>
                  {error ? (
                    <p role="alert">{error}</p>
                  ) : !result ? (
                    <p className="notice">Reading catalog…</p>
                  ) : (
                    <>
                      <DataGrid
                        g={result.grid}
                        sort={{
                          index: filters.sort,
                          desc: filters.desc,
                          by: (i) => change({ sort: i, desc: filters.sort === i && !filters.desc }),
                        }}
                      />
                      <div className="row block">
                        <small>
                          {result.count} matches · Page {filters.page + 1} of{' '}
                          {Math.max(1, Math.ceil(result.count / pageSize))}
                        </small>
                        <button
                          className="right"
                          disabled={!filters.page}
                          onClick={() => change({ page: filters.page - 1 })}
                        >
                          <ChevronLeft />
                          Previous
                        </button>
                        <button
                          disabled={(filters.page + 1) * pageSize >= result.count}
                          onClick={() => change({ page: filters.page + 1 })}
                        >
                          Next
                          <ChevronRight />
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          </div>
        </>
      )}
    </>
  )
}
