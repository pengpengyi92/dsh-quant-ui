import init from 'sql.js'
import wasm from 'sql.js/dist/sql-wasm-browser.wasm?url'
import { inspect, query } from './engine'
import { message, maxBytes, type Request, type Reply } from './types'
import { demoSql } from './demo'

const ready = init({ locateFile: () => wasm })
let db: import('sql.js').Database | undefined
self.onmessage = async ({ data }: { data: Request & { id: number } }) => {
  const { id } = data
  let reply: Reply
  try {
    if (data.kind === 'open') {
      const SQL = await ready
      const bytes = data.bytes
      if (
        bytes &&
        (bytes.length > maxBytes || new TextDecoder().decode(bytes.slice(0, 16)) !== 'SQLite format 3\0')
      )
        throw Error('Choose an uncompressed SQLite 3 catalog (up to 32 MiB).')
      db = new SQL.Database(bytes)
      if (!bytes) db.run(demoSql)
      const value = inspect(db)
      if (
        !value.some((r) =>
          ['catalog_item', 'catalog_entry', 'v_module_catalog', 'catalog_link', 'module_registry'].includes(
            r.name,
          ),
        )
      )
        throw Error(
          'Unrecognized catalog. Import a DSH Quant catalog built from database/schema.sql and seed.sql.',
        )
      reply = { id, value }
    } else {
      if (!db) throw Error('Catalog not loaded')
      reply = { id, value: query(db, data.sql, data.params) }
    }
  } catch (e) {
    reply = { id, error: message(e), code: data.kind === 'open' ? 'INVALID' : 'QUERY' }
  }
  self.postMessage(reply)
}
