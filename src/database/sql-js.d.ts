// Narrow surface of the pinned sql.js WASM build used by this worker.
declare module 'sql.js' {
  export interface Database {
    run(sql: string, params?: (number | string | null)[]): void
    close(): void
    prepare(
      sql: string,
      params?: (number | string | null)[],
    ): {
      step(): boolean
      getColumnNames(): string[]
      get(): (string | number | null | Uint8Array)[]
      free(): void
    }
  }
  export default function init(options: {
    locateFile: (path: string) => string
  }): Promise<{ Database: new (bytes?: Uint8Array) => Database }>
}
