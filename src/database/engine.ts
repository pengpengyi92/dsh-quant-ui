import type { Database } from 'sql.js'
import { maxRows, message, type Cell, type Grid, type Relation, type Schema } from './types.ts'
import { readOnly, quote } from './sql.ts'

function run(db: Database, sql: string, params: Cell[] = [], limit = maxRows): Grid {
  const start = performance.now()
  const statement = db.prepare(sql, params)
  try {
    const columns = statement.getColumnNames(),
      rows: Cell[][] = []
    let size = 0,
      truncated = false
    while (statement.step()) {
      if (rows.length === limit) {
        truncated = true
        break
      }
      const row = statement.get().map((v) => {
        if (v instanceof Uint8Array) return '[BLOB · ' + v.byteLength + ' bytes]'
        size += typeof v === 'string' ? v.length : 8
        if (size > 2_000_000) throw Error('Result too large. Select fewer columns or rows.')
        return v
      })
      rows.push(row)
    }
    return { columns, rows, truncated, ms: Math.round(performance.now() - start) }
  } finally {
    statement.free()
  }
}

export function query(db: Database, sql: string, params: Cell[] = []) {
  readOnly(sql)
  return run(db, sql, params)
}

export function inspect(db: Database): Schema {
  db.run('PRAGMA trusted_schema = OFF; PRAGMA temp_store = MEMORY; PRAGMA query_only = ON;')
  if (run(db, 'PRAGMA query_only').rows[0]?.[0] !== 1) throw Error('Cannot enable read-only mode.')
  const objects = run(
    db,
    "SELECT name,type FROM sqlite_schema WHERE type IN ('table','view') AND name NOT GLOB 'sqlite_*' ORDER BY type,name",
  )
  if (objects.truncated) throw Error('Catalog exceeds the 500 relation limit.')
  return objects.rows.map(([n, t]) => {
    const name = String(n)
    const rel: Relation = {
      name,
      type: t === 'table' ? 'table' : 'view',
      count: null,
      columns: [],
      indexes: [],
    }
    try {
      const columns = run(db, 'SELECT name,type,pk FROM pragma_table_info(?)', [name])
      if (columns.truncated) throw Error('Too many columns to preview.')
      rel.columns = columns.rows.map(([col, type, pk]) => ({
        name: String(col),
        type: String(type || '—'),
        pk: Number(pk),
      }))
      rel.indexes = run(db, 'SELECT name FROM pragma_index_list(?)', [name]).rows.map((row) => String(row[0]))
      rel.count = Number(run(db, 'SELECT count(*) FROM ' + quote(name)).rows[0][0])
    } catch (e) {
      rel.error = message(e)
    }
    return rel
  })
}
