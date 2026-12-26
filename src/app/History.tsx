import { useEffect, useState } from 'react'
import { ArrowRight, FileText, ChevronRight } from 'lucide-react'
import { message } from '../database/types'
import { artifacts, historySource, type Run, type Job } from '../runtime/adapters'
const date = (s: string | null) => s?.replace('T', ' ').replace('Z', '') ?? '—'
const duration = (r: Run) => (r.finish ? (Date.parse(r.finish) - Date.parse(r.start)) / 1000 + ' s' : '—')
export function useRuns() {
  const [runs, setRuns] = useState<Run[]>([])
  const [jobs, setJobs] = useState<Job[]>([])
  const [error, fail] = useState('')
  const [loading, busy] = useState(true)
  useEffect(() => {
    let live = true
    Promise.all([historySource.listJobs(), historySource.listRuns({})])
      .then(([j, r]) => {
        if (live) {
          setJobs(j)
          setRuns(r)
        }
      })
      .catch((e) => {
        if (live) fail(message(e))
      })
      .finally(() => {
        if (live) busy(false)
      })
    return () => {
      live = false
    }
  }, [])
  return { jobs, runs, error, loading }
}
export type HistoryModel = ReturnType<typeof useRuns>
export function RunList({
  model,
  open,
  compact = false,
}: {
  model: HistoryModel
  open: (r?: Run) => void
  compact?: boolean
}) {
  return (
    <section className="box">
      <div className="row block">
        <h2>{compact ? 'Run history' : 'Runs'}</h2>
        <span className="tag demo">Demo History</span>
        {compact && (
          <button className="bare right" onClick={() => open()}>
            View all <ArrowRight />
          </button>
        )}
      </div>
      {model.error ? (
        <p role="alert">{model.error}</p>
      ) : !model.runs.length ? (
        <p className="notice">{model.loading ? 'Loading history…' : 'No runs'}</p>
      ) : (
        <div className="table-wrap">
          <table className="runs">
            <thead>
              <tr>
                <th>Job</th>
                <th>Module</th>
                {!compact && (
                  <>
                    <th>Run ID</th>
                    <th>Started (UTC)</th>
                    <th>Finished (UTC)</th>
                  </>
                )}
                <th>Duration</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {model.runs.map((r) => (
                <tr key={r.id} onClick={() => open(r)}>
                  <td>
                    <button
                      className="bare"
                      onClick={(e) => {
                        e.stopPropagation()
                        open(r)
                      }}
                    >
                      {model.jobs.find((j) => j.id === r.jobId)?.name ?? r.jobId}
                    </button>{' '}
                    <small>Demo</small>
                  </td>
                  <td>{r.module}</td>
                  {!compact && (
                    <>
                      <td>{r.id}</td>
                      <td>{date(r.start)}</td>
                      <td>{date(r.finish)}</td>
                    </>
                  )}
                  <td>{duration(r)}</td>
                  <td>
                    <span className={'badge ' + r.status}>
                      <i />
                      {r.status}
                    </span>
                  </td>
                  <td>
                    <ChevronRight />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
export function RuntimePage({
  model,
  jobs,
  selected,
  open,
}: {
  model: HistoryModel
  jobs: boolean
  selected?: Run
  open: (r?: Run) => void
}) {
  const [detail, setDetail] = useState<{ run: Run; logs: string[] }>()
  const [report, setReport] = useState('')
  const [error, fail] = useState('')
  useEffect(() => {
    let live = true
    setDetail(undefined)
    setReport('')
    fail('')
    if (selected)
      Promise.all([historySource.getRun(selected.id), historySource.getRunLogs(selected.id)])
        .then(([run, logs]) => {
          if (live) setDetail({ run, logs })
        })
        .catch((e) => {
          if (live) fail(message(e))
        })
    return () => {
      live = false
    }
  }, [selected])
  const r = detail?.run
  return (
    <>
      <p className="notice">
        Runtime connector unavailable · Demo History only. These examples do not schedule or execute jobs.
      </p>
      {jobs ? (
        <section className="box">
          <div className="row block">
            <h2>Schedules</h2>
            <span className="tag demo">Demo</span>
          </div>
          {model.error && <p role="alert">{model.error}</p>}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  {[
                    'Job',
                    'ID',
                    'Module',
                    'Cron',
                    'Timezone',
                    'State',
                    'Next run',
                    'Last run',
                    'Last status',
                  ].map((c) => (
                    <th key={c}>{c}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {model.jobs.map((j) => (
                  <tr key={j.id} onClick={() => open(model.runs.find((r) => r.jobId === j.id))}>
                    <td>
                      <button className="bare">{j.name}</button> · Demo
                    </td>
                    <td>{j.id}</td>
                    <td>{j.module}</td>
                    <td>{j.schedule}</td>
                    <td>{j.zone}</td>
                    <td>{j.enabled ? 'Enabled' : 'Paused'}</td>
                    <td>{date(j.next)}</td>
                    <td>{date(j.last)}</td>
                    <td>{j.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <RunList model={model} open={open} />
      )}
      {error && <p role="alert">{error}</p>}
      {!jobs && r && (
        <section className="box details">
          <h2>
            Demo · {r.id} / {r.jobId} · {r.module} · {r.status}
          </h2>
          <p>
            {date(r.start)} — {date(r.finish)} UTC · {duration(r)}
          </p>
          <p>Input · {r.input}</p>
          <p>Output · {r.output ?? 'None'}</p>
          {r.output && (
            <button
              onClick={() =>
                artifacts
                  .read(r.output!)
                  .then(setReport)
                  .catch((e) => fail(message(e)))
              }
            >
              <FileText />
              Open demo report
            </button>
          )}
          {report && <pre>{report}</pre>}
          <h3>Demo logs</h3>
          <pre>{detail?.logs.join('\n')}</pre>
          {r.error && <p role="alert">{r.error}</p>}
        </section>
      )}
    </>
  )
}
