import { maxRows, type Grid } from './types.ts'

export const starters = [
  ['v_module_catalog', "SELECT *\nFROM v_module_catalog\nWHERE module_key = 'PDAT';"],
  [
    'v_module_catalog_links',
    "SELECT *\nFROM v_module_catalog_links\nWHERE module_key = 'PDAT'\nORDER BY display_name, link_type;",
  ],
  [
    'v_module_research_papers',
    "SELECT *\nFROM v_module_research_papers\nWHERE module_key = 'PAAT'\nORDER BY publication_year DESC, title;",
  ],
  ['v_contribution_history', 'SELECT *\nFROM v_contribution_history\nORDER BY merged_at DESC;'],
] as const
export const quote = (s: string) => '"' + s.replaceAll('"', '""') + '"'

// Keep quoted strings, identifiers and comments intact, including escaped delimiters.
const token =
  /--[^\n]*|\/\*[\s\S]*?\*\/|'(?:''|[^'])*'|"(?:""|[^"])*"|`(?:``|[^`])*`|\[[^\]]*\]|[\w$]+|\s+|./gu
const comment = (t: string) => t.startsWith('--') || t.startsWith('/*')
export function readOnly(sql: string) {
  if (sql.length > 32000 || sql.includes('\0')) throw Error('Invalid SQL or over 32,000 characters.')
  const words = (sql.match(token) ?? []).filter((t) => t.trim() && !comment(t))
  if (words.at(-1) === ';') words.pop()
  if (!/^(select|with)$/i.test(words[0] ?? '') || words.includes(';'))
    throw Error('Read-only · enter a single SELECT or WITH … SELECT statement.')
  for (const w of words) {
    if (
      /^(insert|update|delete|drop|alter|create|replace|attach|detach|pragma|vacuum|reindex|analyze|begin|commit|rollback|savepoint|release|endtransaction)$/i.test(
        w,
      )
    )
      throw Error('Read-only · ' + w + ' is disabled.')
    if (
      /^(load_extension|readfile|writefile|edit|fts3_tokenizer|pragma_.*)$/i.test(
        w.replace(/^["'`\[]|["'`\]]$/g, ''),
      )
    )
      throw Error('Extensions, files and PRAGMAs are disabled.')
  }
}
export function formatSql(sql: string) {
  return (sql.match(token) ?? [])
    .map((t) => {
      if (/^(from|where|join|limit|offset|having|order|group|union)$/i.test(t)) return '\n' + t.toUpperCase()
      return /^(with|as|by|select|and|or|desc|asc|on|distinct|null|is|not|like|in)$/i.test(t)
        ? t.toUpperCase()
        : t
    })
    .join('')
    .trim()
}
export function serialize(g: Grid, format: 'csv' | 'json') {
  if (format === 'json')
    return JSON.stringify({ columns: g.columns, rows: g.rows, truncated: g.truncated }, null, 2)
  return [g.columns, ...g.rows]
    .map((row) =>
      row
        .map((cell) => {
          let value = String(cell ?? '')
          if (typeof cell === 'string' && /^(\s*[=+@-]|[\r\n\t])/.test(value)) value = "'" + value
          return '"' + value.replaceAll('"', '""') + '"'
        })
        .join(','),
    )
    .join('\r\n')
}
export function resultSize(g: Grid) {
  return (
    g.rows.length +
    (g.rows.length === 1 ? ' row' : ' rows') +
    (g.truncated ? ' · first ' + maxRows + ' only' : '') +
    ' · ' +
    g.ms +
    ' ms'
  )
}
