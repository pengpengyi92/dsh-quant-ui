import { AdapterError, type Module } from '../database/types'
import { manifest } from './manifest'

export interface ToolRegistryAdapter {
  state: 'SNAPSHOT' | 'UNAVAILABLE'
  listTools(): readonly string[]
}
export const registry: ToolRegistryAdapter = { state: 'SNAPSHOT', listTools: () => manifest.names }
export const manifestUrl =
  'https://github.com/pengpengyi92/dsh-quant/blob/' + manifest.commit + '/mcp/tools.json'
type RuntimeState = 'UNAVAILABLE' | 'DEMO_DATA' | 'RUNTIME_CONNECTED'
export type Status = 'Success' | 'Failed' | 'Cancelled' | 'Running'
export type Job = {
  id: string
  name: string
  module: Module
  schedule: string
  zone: string
  enabled: boolean
  next: string | null
  last: string | null
  status: Status
}
export type Run = {
  id: string
  jobId: string
  module: Module
  start: string
  finish: string | null
  status: Status
  input: string
  output: string | null
  error?: string
}
export type Filters = { module?: Module; status?: Status; jobId?: string }
export interface RuntimeSchedulerAdapter {
  readonly state: RuntimeState
  listJobs(): Promise<Job[]>
  listRuns(filters: Filters): Promise<Run[]>
  getRun(runId: string): Promise<Run>
  getRunLogs(runId: string): Promise<string[]>
}
export interface ArtifactAdapter {
  readonly state: RuntimeState
  read(ref: string): Promise<string>
}
const unavailable = async (): Promise<never> => {
  throw new AdapterError('UNAVAILABLE', 'Runtime connector unavailable')
}
export class UnavailableRuntimeSchedulerAdapter implements RuntimeSchedulerAdapter {
  readonly state = 'UNAVAILABLE'
  listJobs = unavailable
  listRuns = unavailable
  getRun = unavailable
  getRunLogs = unavailable
}
const runs: Run[] = [
  {
    id: 'demo-003',
    jobId: 'example-01',
    module: 'PDAT',
    start: '2026-01-09T08:00:00Z',
    finish: '2026-01-09T08:00:12Z',
    status: 'Success',
    input: 'sample/quality.json',
    output: 'sample/quality.txt',
  },
  {
    id: 'demo-002',
    jobId: 'example-02',
    module: 'PAAT',
    start: '2026-01-09T07:30:00Z',
    finish: '2026-01-09T07:30:04Z',
    status: 'Failed',
    input: 'sample/factors.json',
    output: null,
    error: 'Example series has fewer than 20 observations.',
  },
  {
    id: 'demo-001',
    jobId: 'example-03',
    module: 'PRT',
    start: '2026-01-08T18:00:00Z',
    finish: '2026-01-08T18:00:08Z',
    status: 'Cancelled',
    input: 'sample/risk.json',
    output: null,
  },
]
const jobs: Job[] = runs.map((run, i) => ({
  id: run.jobId,
  name: ['Data quality check', 'Factor evaluation', 'Risk report'][i],
  module: run.module,
  schedule: ['0 8 * * 1-5', '30 7 * * *', '0 18 * * *'][i],
  zone: 'UTC',
  enabled: false,
  next: null,
  last: run.start,
  status: run.status,
}))
async function getRun(id: string) {
  const run = runs.find((r) => r.id === id)
  if (!run) throw new AdapterError('INVALID', 'Unknown demo run.')
  return run
}
export const demoHistory: RuntimeSchedulerAdapter = {
  state: 'DEMO_DATA',
  async listJobs() {
    return jobs
  },
  async listRuns(f) {
    return runs.filter(
      (r) =>
        (!f.module || f.module === r.module) &&
        (!f.status || f.status === r.status) &&
        (!f.jobId || f.jobId === r.jobId),
    )
  },
  getRun,
  async getRunLogs(id) {
    const r = await getRun(id)
    return ['Demo only · ' + r.input, r.error ?? r.status]
  },
}
export const artifacts: ArtifactAdapter = {
  state: 'DEMO_DATA',
  async read(ref) {
    if (ref !== 'sample/quality.txt') throw new AdapterError('INVALID', 'No example report for this run.')
    return 'Demo quality report\n120 synthetic observations · 0 missing timestamps · 0 duplicate rows.'
  },
}
export const runtime: RuntimeSchedulerAdapter = new UnavailableRuntimeSchedulerAdapter()
export const historySource = runtime.state === 'UNAVAILABLE' ? demoHistory : runtime
