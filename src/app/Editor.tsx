import { useState } from 'react'
import { Play, Bookmark, Download, Trash2, AlignLeft } from 'lucide-react'
import { message, type Grid } from '../database/types'
import { starters, formatSql, resultSize, serialize } from '../database/sql'
import { useCatalog, Connect, Badge } from './catalog'
import { DataGrid } from './Grid'

function download(g: Grid, format: 'csv' | 'json') {
  const url = URL.createObjectURL(
    new Blob([serialize(g, format)], {
      type: format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json',
    }),
  )
  const a = document.createElement('a')
  a.href = url
  a.download = 'dsh-result.' + format
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
export function Editor() {
  const { schema, query, connected, log } = useCatalog()
  const [sql, write] = useState<string>(starters[0][1])
  const [result, show] = useState<Grid>()
  const [error, report] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, save] = useState<string[]>([])
  const [history, record] = useState<string[]>([])
  const missing = (name: string) => !schema.some((r) => r.type === 'view' && r.name === name && !r.error)
  function load(text: string) {
    write(text)
    show(undefined)
    report('')
  }
  async function run() {
    if (!sql.trim() || busy) return
    show(undefined)
    report('')
    record((h) => [sql, ...h.filter((x) => x !== sql)].slice(0, 50))
    const view = starters.find(
      ([name]) => new RegExp('\\b(?:from|join)\\s+' + name + '\\b', 'i').test(sql) && missing(name),
    )
    if (view) {
      report('View ' + view[0] + ' unavailable. Check Data Explorer or rebuild from a newer DSH schema.')
      return
    }
    setBusy(true)
    try {
      const g = await query(sql)
      show(g)
      log('SQL · ' + resultSize(g))
    } catch (e) {
      report(message(e))
    } finally {
      setBusy(false)
    }
  }
  if (!connected) return <Connect />
  return (
    <div className="browser">
      <div className="box schema snippets">
        <h3>Starter queries</h3>
        {starters.map(([name, text]) => (
          <button disabled={busy} key={name} onClick={() => load(text)}>
            {name}
            {missing(name) && <small>Unavailable</small>}
          </button>
        ))}
        {(['Saved snippets', 'Query history'] as const).map((label, i) => {
          const list = i ? history : saved
          return (
            <div key={label}>
              <h3>
                {label} · {list.length}
              </h3>
              {!list.length && <p>None in this session</p>}
              {list.map((t) => (
                <button disabled={busy} title={t} key={t} onClick={() => load(t)}>
                  {t.slice(0, 65)}
                </button>
              ))}
            </div>
          )
        })}
      </div>
      <section className="box relation">
        <div className="row block">
          <Badge />
          <small>Read-only · 500 rows · 5s</small>
        </div>
        <textarea
          disabled={busy}
          aria-label="SQL query"
          className="sql"
          spellCheck={false}
          value={sql}
          onChange={(e) => load(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
              e.preventDefault()
              void run()
            }
          }}
        />
        <div className="row block">
          <button className="primary" disabled={busy || !sql.trim()} onClick={run}>
            <Play />
            {busy ? 'Running…' : 'Run'}
          </button>
          <button disabled={busy} onClick={() => load(formatSql(sql))}>
            <AlignLeft />
            Format
          </button>
          <button disabled={busy} onClick={() => load('')}>
            <Trash2 />
            Clear
          </button>
          <button
            disabled={!sql.trim()}
            onClick={() => save((s) => (s.includes(sql) ? s.filter((t) => t !== sql) : [sql, ...s]))}
          >
            <Bookmark />
            {saved.includes(sql) ? 'Unsave' : 'Save snippet'}
          </button>
        </div>
        {error && <p role="alert">{error}</p>}
        {result && (
          <>
            <div className="row block">
              <h2>Results</h2>
              <small>{resultSize(result)}</small>
              <button className="right" onClick={() => download(result, 'csv')}>
                <Download />
                CSV
              </button>
              <button onClick={() => download(result, 'json')}>
                <Download />
                JSON
              </button>
            </div>
            <DataGrid g={result} />
          </>
        )}
      </section>
    </div>
  )
}
