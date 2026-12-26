import { useState, useCallback, useEffect, useRef, createContext, useContext } from 'react'
import { ArrowUpFromLine, Database, Unplug, FlaskConical } from 'lucide-react'
import { DemoCatalogDataSource, LocalSQLiteCatalogDataSource } from '../database/adapters'
import { message, type Schema, type CatalogDataSource, type Cell } from '../database/types'
export type Log = (text: string, error?: boolean) => void
export function useConnection(log: Log) {
  const input = useRef<HTMLInputElement>(null)
  const active = useRef<CatalogDataSource>()
  const [version, bump] = useState(0)
  const [error, setError] = useState('')
  const [loading, busy] = useState(false)
  const [schema, setSchema] = useState<Schema>([])
  const open = useCallback(
    async (source?: CatalogDataSource) => {
      active.current?.close()
      active.current = source
      bump((v) => v + 1)
      setSchema([])
      setError('')
      busy(!!source)
      if (!source) {
        log('Catalog disconnected')
        return
      }
      try {
        const next = await source.open()
        if (active.current !== source) return
        setSchema(next)
        log(
          (source.state === 'DEMO_DATA' ? 'Demo' : 'Local SQLite') +
            ' · ' +
            next.length +
            ' relations loaded',
        )
      } catch (e) {
        if (active.current === source) {
          log(message(e), true)
          setError(message(e))
        }
      } finally {
        if (active.current === source) busy(false)
      }
    },
    [log],
  )
  const query = useCallback(
    async (sql: string, params?: Cell[]) => {
      const source = active.current
      if (!source) throw Error('Catalog not loaded')
      try {
        return await source.query(sql, params)
      } catch (e) {
        if (active.current === source) {
          log(message(e), true)
          if (source.state === 'ERROR') {
            setSchema([])
            setError(message(e))
            bump((v) => v + 1)
          }
        }
        throw e
      }
    },
    [log],
  )
  useEffect(() => () => active.current?.close(), [])
  const connected = !!schema.length
  const demo = active.current?.state === 'DEMO_DATA'
  const label = loading
    ? 'Opening SQLite…'
    : error
      ? 'Import or connection error'
      : connected
        ? demo
          ? 'Demo Data'
          : 'Local SQLite'
        : 'Catalog not loaded'
  return {
    schema,
    error,
    loading,
    label,
    connected,
    version,
    demo,
    query,
    log,
    name: active.current?.name,
    choose: () => input.current?.click(),
    sample: () => open(new DemoCatalogDataSource()),
    disconnect: () => open(),
    picker: (
      <input
        hidden
        ref={input}
        type="file"
        aria-label="SQLite catalog"
        accept=".sqlite,.db,.sqlite3"
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) void open(new LocalSQLiteCatalogDataSource(f))
        }}
      />
    ),
  }
}
export type Connection = ReturnType<typeof useConnection>
export const Context = createContext<Connection | null>(null)
export function useCatalog() {
  return useContext(Context)!
}
export function Badge() {
  const c = useCatalog()
  return (
    <span
      className={'badge ' + (c.error ? 'negative' : c.connected ? (c.demo ? 'demo' : 'positive') : '')}
      title={c.name}
    >
      <i />
      {c.label}
    </span>
  )
}
export function ImportButtons() {
  const c = useCatalog()
  return (
    <div className="row import">
      <button className="primary" disabled={c.loading} onClick={c.choose}>
        <ArrowUpFromLine />
        Import SQLite
      </button>
      {c.connected || c.loading ? (
        <button onClick={c.disconnect}>
          <Unplug />
          Disconnect
        </button>
      ) : (
        <button onClick={c.sample}>
          <FlaskConical />
          Try demo
        </button>
      )}
    </div>
  )
}
export function Connect() {
  const c = useCatalog()
  return (
    <div className="box empty">
      <Database size={32} />
      <h2>{c.label}</h2>
      {c.error && <p role="alert">{c.error}</p>}
      <p>Open a DSH Quant catalog to browse resources and run read-only SQL. Files stay in this tab.</p>
      <ImportButtons />
      <a
        href="https://github.com/pengpengyi92/dsh-quant/tree/master/database"
        target="_blank"
        rel="noreferrer"
      >
        How to build the catalog ↗
      </a>
    </div>
  )
}
