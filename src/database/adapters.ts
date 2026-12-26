import {
  AdapterError,
  maxBytes,
  type CatalogDataSource,
  type Cell,
  type Grid,
  type Schema,
  type Request,
  type Reply,
  type SourceState,
} from './types'
type Pending = { resolve: (v: Schema | Grid) => void; reject: (e: AdapterError) => void; timer: number }

abstract class WorkerCatalog implements CatalogDataSource {
  abstract readonly name: string
  protected abstract readonly source: SourceState
  state: SourceState = 'NOT_CONNECTED'
  private worker?: Worker
  private id = 0
  private pending = new Map<number, Pending>()
  protected async bytes(): Promise<Uint8Array | undefined> {
    return undefined
  }
  async open() {
    try {
      const bytes = await this.bytes()
      if (this.state === 'ERROR') throw new AdapterError('CLOSED', 'Import cancelled.')
      const w = (this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }))
      w.onerror = () =>
        this.stop(
          new AdapterError(
            'UNAVAILABLE',
            'SQLite worker failed. Check browser WASM support and reload the catalog.',
          ),
        )
      w.onmessage = ({ data }: MessageEvent<Reply>) => {
        const p = this.pending.get(data.id)
        if (!p) return
        this.pending.delete(data.id)
        clearTimeout(p.timer)
        if ('error' in data) p.reject(new AdapterError(data.code, data.error))
        else p.resolve(data.value)
      }
      const result = (await this.send({ kind: 'open', bytes })) as Schema
      this.state = this.source
      return result
    } catch (e) {
      const error = e instanceof AdapterError ? e : new AdapterError('INVALID', String(e))
      this.stop(error)
      throw error
    }
  }
  private send(request: Request) {
    return new Promise<Grid | Schema>((resolve, reject) => {
      const id = ++this.id
      if (!this.worker)
        return reject(new AdapterError('CLOSED', 'Catalog disconnected. Reopen it to continue.'))
      const timer = window.setTimeout(
        () =>
          this.stop(
            new AdapterError('TIMEOUT', 'SQLite time limit exceeded. Reopen the catalog to continue.'),
          ),
        request.kind === 'open' ? 15000 : 5000,
      )
      this.pending.set(id, { resolve, reject, timer })
      this.worker.postMessage(
        { ...request, id },
        request.kind === 'open' && request.bytes ? [request.bytes.buffer] : [],
      )
    })
  }
  query(sql: string, params: Cell[] = []) {
    return this.send({ kind: 'query', sql, params }) as Promise<Grid>
  }
  private stop(reason: AdapterError) {
    this.worker?.terminate()
    this.worker = undefined
    this.state = 'ERROR'
    this.pending.forEach((p) => {
      clearTimeout(p.timer)
      p.reject(reason)
    })
    this.pending.clear()
  }
  close() {
    this.stop(new AdapterError('CLOSED', 'Catalog closed.'))
  }
}
export class DemoCatalogDataSource extends WorkerCatalog {
  readonly name = 'Sample catalog'
  protected readonly source = 'DEMO_DATA'
}
export class LocalSQLiteCatalogDataSource extends WorkerCatalog {
  protected readonly source = 'LOCAL_SQLITE_IMPORTED'
  readonly name: string
  private file: File
  constructor(file: File) {
    super()
    this.file = file
    this.name = file.name
  }
  protected async bytes() {
    if (this.file.size > maxBytes || /p[-_ ]?quant|hk_financial_firm_registry/i.test(this.name))
      throw new AdapterError(
        'INVALID',
        'Select a DSH Quant SQLite catalog up to 32 MiB. Private research files are excluded.',
      )
    return new Uint8Array(await this.file.arrayBuffer())
  }
}
