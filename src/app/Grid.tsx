import { useState, useEffect } from 'react'
import { Copy, X, ArrowUpDown, ArrowUp, ArrowDown, ExternalLink, ChevronRight } from 'lucide-react'
import { details } from '../database/browse'
import { message, type Grid, type Cell } from '../database/types'
import { useCatalog } from './catalog'

function link(value: Cell) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false
  try {
    const u = new URL(value)
    return !u.username && !u.password
  } catch {
    return false
  }
}
function Value({ value, copy = false }: { value: Cell; copy?: boolean }) {
  const [status, setStatus] = useState('')
  if (value === null) return <small>NULL</small>
  if (!link(value)) return <>{String(value)}</>
  return (
    <>
      <a href={String(value)} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
        {String(value)} <ExternalLink size={12} />
      </a>
      {copy && (
        <button
          className="bare"
          title="Copy URL"
          onClick={() =>
            navigator.clipboard?.writeText(String(value)).then(
              () => setStatus('Copied'),
              () => setStatus('Copy unavailable'),
            ) ?? setStatus('Copy unavailable')
          }
        >
          <Copy />
          {status}
        </button>
      )}
    </>
  )
}

function Fields({ columns, row }: { columns: string[]; row: Cell[] }) {
  return (
    <dl>
      {columns.map((c, i) => (
        <div key={i}>
          <dt>{c}</dt>
          <dd>
            <Value copy value={row[i]} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

function Inspector({ g, row, close }: { g: Grid; row: Cell[]; close: () => void }) {
  const { schema, query } = useCatalog()
  const [related, setRelated] = useState<{ title: string; data: Grid }[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let live = true
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', key)
    Promise.all(
      details(schema, g.columns, row).map(async (p) => ({
        title: p.title,
        data: await query(p.sql, p.params),
      })),
    )
      .then((r) => {
        if (live) setRelated(r)
      })
      .catch((e) => {
        if (live) setError(message(e))
      })
    return () => {
      live = false
      window.removeEventListener('keydown', key)
    }
  }, [row, query, schema, g])
  return (
    <div className="shade" onClick={close}>
      <aside
        className="inspector"
        role="dialog"
        aria-label="Resource details"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="row">
          <h2>Resource details</h2>
          <button autoFocus className="right" aria-label="Close details" onClick={close}>
            <X />
          </button>
        </div>
        <Fields columns={g.columns} row={row} />
        {error && <p role="alert">{error}</p>}
        {related
          .filter((r) => r.data.rows.length > 0)
          .map(({ title, data }) => (
            <details open={title !== 'catalog_item'} key={title}>
              <summary>
                {title} · {data.rows.length}
                {data.truncated ? '+' : ''}
              </summary>
              {data.rows.map((r, i) => (
                <Fields key={i} columns={data.columns} row={r} />
              ))}
            </details>
          ))}
      </aside>
    </div>
  )
}
type Sort = { index: number; desc: boolean; by: (i: number) => void }
export function DataGrid({ g, sort }: { g: Grid; sort?: Sort }) {
  const [selected, select] = useState<Cell[]>()
  return (
    <>
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th>
              {g.columns.map((c, i) => (
                <th key={i}>
                  {sort ? (
                    <button className="bare" onClick={() => sort.by(i)}>
                      {c}
                      {sort.index === i ? sort.desc ? <ArrowDown /> : <ArrowUp /> : <ArrowUpDown />}
                    </button>
                  ) : (
                    c
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {g.rows.map((r, i) => (
              <tr key={i} onClick={() => select(r)}>
                <td>
                  <button className="bare" aria-label={'Details row ' + (i + 1)}>
                    {i + 1}
                    <ChevronRight />
                  </button>
                </td>
                {r.map((v, j) => (
                  <td key={j} title={String(v)}>
                    <Value value={v} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!g.rows.length && <p className="notice">No matching rows.</p>}
      {selected && g.rows.includes(selected) && (
        <Inspector g={g} row={selected} close={() => select(undefined)} />
      )}
    </>
  )
}
