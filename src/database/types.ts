export const keys = ['PDAT', 'PAAT', 'PCPT', 'PRT', 'PET'] as const
export type Module = (typeof keys)[number]
export type SourceState =
  'NOT_CONNECTED' | 'LOCAL_SQLITE_IMPORTED' | 'RUNTIME_CONNECTED' | 'DEMO_DATA' | 'ERROR'
export type Cell = string | number | null
export type Grid = { columns: string[]; rows: Cell[][]; truncated: boolean; ms: number }
export type Relation = {
  name: string
  type: 'table' | 'view'
  count: number | null
  columns: { name: string; type: string; pk: number }[]
  indexes: string[]
  error?: string
}
export type Schema = Relation[]
export type Issue = 'UNAVAILABLE' | 'INVALID' | 'TIMEOUT' | 'QUERY' | 'CLOSED'
export class AdapterError extends Error {
  code: Issue
  constructor(code: Issue, message: string) {
    super(message)
    this.code = code
  }
}
export type Request = { kind: 'open'; bytes?: Uint8Array } | { kind: 'query'; sql: string; params: Cell[] }
export type Reply = { id: number; value: Schema | Grid } | { id: number; error: string; code: Issue }
export interface CatalogDataSource {
  readonly state: SourceState
  readonly name: string
  open(): Promise<Schema>
  query(sql: string, params?: Cell[]): Promise<Grid>
  close(): void
}
export const maxBytes = 32 * 1024 * 1024
export const maxRows = 500
export function message(e: unknown) {
  return e instanceof Error ? e.message : String(e)
}
