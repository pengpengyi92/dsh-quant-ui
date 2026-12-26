import type { Schema, Cell, Relation, Module } from './types.ts'
import { quote } from './sql.ts'
export const pageSize = 20
export const has = (schema: Schema, table: string, ...fields: string[]) =>
  schema.some((r) => r.name === table && !r.error && fields.every((f) => r.columns.some((c) => c.name === f)))
export type Filters = { search: string; module: Module | ''; sort: number; desc: boolean; page: number }
export function preview(schema: Schema, rel: Relation, filters: Filters) {
  const { search, module, sort, desc, page } = filters
  const predicates: string[] = [],
    params: Cell[] = []
  const columns = rel.columns.map((c) => 't.' + quote(c.name))
  const table = rel.name
  const item = has(schema, table, 'item_id')
  if (!columns.length || rel.error) throw Error(rel.error || 'No readable columns.')
  if (module) {
    if (has(schema, table, 'module_key')) predicates.push('t.module_key = ?')
    else if (
      table === 'research_publication' &&
      has(schema, table, 'publication_id') &&
      has(schema, 'publication_module_link', 'module_key', 'publication_id')
    )
      predicates.push(
        't.publication_id IN (SELECT publication_id FROM publication_module_link WHERE module_key=?)',
      )
    else if (item && has(schema, 'catalog_item_module_link', 'module_key', 'item_id'))
      predicates.push('t.item_id IN (SELECT item_id FROM catalog_item_module_link WHERE module_key=?)')
    else if (item && has(schema, 'v_module_catalog', 'module_key', 'item_id'))
      predicates.push('t.item_id IN (SELECT item_id FROM v_module_catalog WHERE module_key=?)')
    else if (
      has(schema, table, 'contribution_id') &&
      has(schema, 'contribution_module_link', 'module_key', 'contribution_id')
    )
      predicates.push(
        't.contribution_id IN (SELECT contribution_id FROM contribution_module_link WHERE module_key=?)',
      )
    else
      throw Error(
        'Module ownership is unavailable for this relation. Clear the filter or load a newer DSH catalog.',
      )
    params.push(module)
  }
  if (search.trim()) {
    const parts = columns.map((c) => 'instr(lower(CAST(' + c + ' AS TEXT)),lower(?))>0')
    if (item && has(schema, 'catalog_link', 'item_id', 'url'))
      parts.push('t.item_id IN (SELECT item_id FROM catalog_link WHERE instr(lower(url),lower(?))>0)')
    if (item && has(schema, 'catalog_item', 'item_id', 'display_name'))
      parts.push(
        't.item_id IN (SELECT item_id FROM catalog_item WHERE instr(lower(display_name),lower(?))>0)',
      )
    predicates.push('(' + parts.join(' OR ') + ')')
    params.push(...parts.map(() => search.trim()))
  }
  const where = predicates.length ? ' WHERE ' + predicates.join(' AND ') : ''
  const order = columns[sort] ? ' ORDER BY ' + columns[sort] + (desc ? ' DESC' : ' ASC') : ''
  const from = ' FROM ' + quote(table) + ' AS t' + where
  return {
    sql: 'SELECT t.*' + from + order + ' LIMIT ' + pageSize + ' OFFSET ' + page * pageSize,
    count: 'SELECT count(*)' + from,
    params,
  }
}

export function details(schema: Schema, fields: string[], row: Cell[]) {
  const id = row[fields.indexOf('item_id')]
  if (id == null) return []
  const sources = [
    'catalog_item',
    'catalog_link',
    'catalog_entry',
    'catalog_item_module_link',
    'data_access_profile',
    'research_publication',
  ]
  const queries = sources
    .filter((t) => has(schema, t, 'item_id'))
    .map((t) => ({ title: t, sql: 'SELECT * FROM ' + quote(t) + ' WHERE item_id=?', params: [id] }))
  if (has(schema, 'source_evidence', 'entry_id') && has(schema, 'catalog_entry', 'entry_id', 'item_id'))
    queries.push({
      title: 'source_evidence',
      sql: 'SELECT * FROM source_evidence WHERE entry_id IN (SELECT entry_id FROM catalog_entry WHERE item_id=?)',
      params: [id],
    })
  return queries
}
