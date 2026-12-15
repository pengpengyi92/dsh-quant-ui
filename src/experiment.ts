import { run, validate, type Config, type Result } from './engine.ts'
import { date, fingerprint, type Dataset } from './data.ts'
import { checkPanels, type Panels } from './core/research-contract.ts'

export const tools = {
  pipeline: 'Strategy Lab',
  factorEvaluate: 'Alpha Lab',
  equityMetrics: 'Portfolio Lab',
  riskMetrics: 'Risk Lab',
  bondAnalytics: 'FICC Lab',
  fundSimulate: 'Execution Lab',
}
export type Tool = keyof typeof tools
export const engine = 'dsh-quant @ 14fa9be'
export const version = 'ide/0.2.0-rc.1'
export const benchmark = 'Buy & hold • gross, first close'
export const limits =
  'Single asset + cash; daily UTC, 365 periods. Frozen rule, not unseen market evidence. No interest, liquidity, partial fills, taxes or live orders. Imported publication dates are user assertions.'
export type Job = { dataset: Dataset; config: Config; hypothesis: string; tool: Tool }
export async function execute({ dataset, config, hypothesis, tool }: Job) {
  const started = performance.now()
  const result = run(dataset, config)
  const hash = await fingerprint(dataset.bars)
  const meta = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    engine,
    version,
    benchmark,
    limits,
    hypothesis,
    tool,
    config,
    source: dataset.source,
    name: dataset.name,
    seed: dataset.seed ?? null,
    hash,
    rows: dataset.bars.length,
    from: date(dataset.bars[0].time),
    to: date(dataset.bars.at(-1)!.time),
    ms: performance.now() - started,
    net: result.metrics.totalReturnPct,
    sharpe: result.metrics.sharpe,
    dd: result.metrics.maxDrawdownPct,
    hold: (result.benchmark.at(-1)! / config.capital - 1) * 100,
  }
  return { meta, result }
}
export type Experiment = Awaited<ReturnType<typeof execute>>
export type RecordRow = Experiment['meta']
export function output(r: Result, tool: Tool) {
  return {
    pipeline: r.panels.portfolio,
    factorEvaluate: r.factor,
    equityMetrics: r.metrics,
    riskMetrics: r.risk,
    bondAnalytics: r.models.bond,
    fundSimulate: r.fund,
  }[tool]
}
export function report({ meta: m, result: r }: Experiment) {
  return [
    '# ' + m.name + ' / ' + m.source,
    m.id + ' · ' + m.timestamp,
    m.hypothesis,
    m.engine + ' · ' + m.version + ' · ' + m.tool,
    m.rows + ' daily bars from ' + m.from + ' to ' + m.to + ' · seed ' + (m.seed ?? 'n/a'),
    'SHA-256: ' + m.hash,
    JSON.stringify(m.config),
    'Strategy ' +
      m.net.toFixed(2) +
      '% vs ' +
      m.hold.toFixed(2) +
      '% (' +
      m.benchmark +
      '). Spread ' +
      (m.net - m.hold).toFixed(2) +
      ' pp.',
    'Sharpe ' +
      m.sharpe.toFixed(3) +
      ' · peak loss ' +
      m.dd.toFixed(2) +
      '% · IC ' +
      r.factor.ic.toFixed(4) +
      ' · beta ' +
      r.risk.beta.toFixed(3),
    r.fills.length + ' fills · fees ' + r.fees.toFixed(2) + ' · slippage ' + r.slippage.toFixed(2),
    'Fixed-rule windows: ' + JSON.stringify(r.windows),
    m.limits,
  ].join('\n\n')
}
export const historyKey = 'dsh.runs.v1'
export function restore(text: string | null): RecordRow[] {
  try {
    const a: RecordRow[] = JSON.parse(text ?? '[]')
    if (!Array.isArray(a)) return []
    return a.slice(0, 30).filter((x) => {
      validate(x.config)
      return (
        x.version === version &&
        Object.hasOwn(tools, x.tool) &&
        typeof x.tool === 'string' &&
        [x.name, x.id, x.timestamp, x.source, x.hash, x.from, x.to, x.hypothesis].every(
          (s) => typeof s === 'string',
        ) &&
        [x.ms, x.net, x.sharpe, x.dd, x.hold, x.rows].every(Number.isFinite)
      )
    })
  } catch {
    return []
  }
}
export function saveFile(name: string, content: string) {
  const link = document.createElement('a')
  link.href = URL.createObjectURL(new Blob([content], { type: 'text/plain;charset=utf-8' }))
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 5000)
}

// Host-owned callback. No implicit data transmission, URL, token, model or live execution.
export type Bridge = { request: (tool: 'readResearchPanels') => Promise<unknown> }
declare global {
  interface Window {
    dshResearch?: Bridge
  }
}
export async function readHost(host?: Bridge): Promise<Panels> {
  if (!host) throw Error('No DSH research adapter installed')
  const panels = await host.request('readResearchPanels')
  checkPanels(panels)
  return panels
}
