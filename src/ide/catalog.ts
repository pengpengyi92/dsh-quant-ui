export type ModuleKey = 'PDAT' | 'PAAT' | 'PCPT' | 'PRT' | 'PET'

export interface CatalogLink {
  label: string
  type: 'Website' | 'Repository' | 'API Docs' | 'Paper' | 'Documentation'
  url: string
}

export interface CatalogResource {
  id: string
  name: string
  module: ModuleKey | 'UNASSIGNED'
  modules?: ModuleKey[]
  category: string
  description: string
  status: string
  links: CatalogLink[]
  publication?: { title: string; authors: string; year: number; venue: string; summary: string; ssrn: string; nber: string }
  entries?: Record<string, unknown>[]
  access?: Record<string, unknown> | null
}

export const MODULES: { key: ModuleKey; name: string; description: string; icon: string }[] = [
  { key: 'PDAT', name: 'Data', description: 'Providers, market data, SDKs and data quality', icon: '◫' },
  { key: 'PAAT', name: 'Alpha', description: 'Papers, factors, indicators and signals', icon: '⌁' },
  { key: 'PCPT', name: 'Model & Portfolio', description: 'ML, backtesting and portfolio research', icon: '◈' },
  { key: 'PRT', name: 'Risk', description: 'VaR, Expected Shortfall and stress testing', icon: '◇' },
  { key: 'PET', name: 'Execution', description: 'Execution simulation and market making', icon: '⇄' },
]

export const RESOURCES: CatalogResource[] = [
  {
    id: 'waditu-tushare', name: 'TuShare Pro', module: 'PDAT', category: 'Financial Data SDK',
    description: 'China financial market data API and Python SDK. Token, points and endpoint permissions apply.',
    status: 'Public SDK',
    links: [
      { label: 'Official website', type: 'Website', url: 'https://tushare.pro' },
      { label: 'GitHub SDK', type: 'Repository', url: 'https://github.com/waditu/tushare' },
      { label: 'API documentation', type: 'API Docs', url: 'https://tushare.pro/document/1?doc_id=27' },
      { label: 'Futures documentation', type: 'Documentation', url: 'https://tushare.pro/document/2?doc_id=135' },
    ],
  },
  {
    id: 'binance', name: 'Binance Market Data', module: 'PDAT', category: 'Market Provider',
    description: 'Native market-provider reference in the DSH Quant market module. Endpoint status and usage rights require separate checks.',
    status: 'Reference', links: [{ label: 'API documentation', type: 'API Docs', url: 'https://developers.binance.com/docs/binance-spot-api-docs' }],
  },
  {
    id: 'okx', name: 'OKX Market Data', module: 'PDAT', category: 'Market Provider',
    description: 'Native market-provider reference for public market candles and related data.',
    status: 'Reference', links: [{ label: 'API documentation', type: 'API Docs', url: 'https://www.okx.com/docs-v5/en/' }],
  },
  {
    id: 'trading-volume-alpha', name: 'Trading Volume Alpha', module: 'PAAT', category: 'Academic Paper',
    description: 'Public research on volume prediction and net-of-cost portfolio alpha. The 2026 SSRN record is related to an earlier NBER working-paper version.',
    status: 'Reference',
    links: [
      { label: 'SSRN paper', type: 'Paper', url: 'https://papers.ssrn.com/sol3/papers.cfm?abstract_id=4802345' },
      { label: 'NBER Working Paper 33037', type: 'Paper', url: 'https://www.nber.org/papers/w33037' },
      { label: 'Chao Zhang faculty profile', type: 'Documentation', url: 'https://sites.google.com/view/chaozhang94/home' },
    ],
  },
  {
    id: 'explaining-realized-returns', name: 'Explaining Realized Returns', module: 'PAAT', category: 'Academic Paper',
    description: 'Working paper on using generative AI to extract interpretable textual reasons from market summaries and explain realized returns.',
    status: 'Reference',
    links: [
      { label: 'SSRN paper', type: 'Paper', url: 'https://papers.ssrn.com/sol3/papers.cfm?abstract_id=7544058' },
      { label: 'Chao Zhang faculty profile', type: 'Documentation', url: 'https://sites.google.com/view/chaozhang94/home' },
    ],
  },
  {
    id: 'chalpha-platform', name: 'Chalpha', module: 'PAAT', category: 'Research Platform',
    description: 'Research platform for exploring historical price-pattern similarity using representation learning. Listed separately from the papers.',
    status: 'Reference', links: [{ label: 'Research platform', type: 'Website', url: 'https://chalpha.ac.cn/' }],
  },
  {
    id: 'wraquant', name: 'wraquant', module: 'PRT', category: 'Risk Library Candidate',
    description: 'Python quantitative toolkit with risk, GARCH, regime, backtesting and MCP-related capabilities claimed by its project documentation. Requires independent review.',
    status: 'Discovery only',
    links: [
      { label: 'GitHub repository', type: 'Repository', url: 'https://github.com/pr1m8/wraquant' },
      { label: 'Documentation', type: 'Documentation', url: 'https://wraquant.readthedocs.io' },
      { label: 'PyPI package', type: 'Documentation', url: 'https://pypi.org/project/wraquant/' },
    ],
  },
  {
    id: 'quantrisklab', name: 'QuantRiskLab', module: 'PRT', category: 'Risk Library Candidate',
    description: 'Educational VaR, Expected Shortfall, Monte Carlo and stress-testing reference. No license file was identified in the inspected repository; reference only.',
    status: 'Discovery only', links: [{ label: 'GitHub repository', type: 'Repository', url: 'https://github.com/kathachn/QuantRiskLab' }],
  },
  {
    id: 'quantdesk', name: 'QuantDesk', module: 'PRT', category: 'Risk Library Candidate',
    description: 'Portfolio optimization, VaR/CVaR and out-of-sample backtesting reference. Not integrated.',
    status: 'Discovery only', links: [{ label: 'GitHub repository', type: 'Repository', url: 'https://github.com/pcsadz4/quantdesk' }],
  },
  {
    id: 'risk-management-dashboard', name: 'Risk Management Dashboard', module: 'PRT', category: 'Risk Library Candidate',
    description: 'Portfolio risk dashboard with VaR backtesting and stress-testing references. Not integrated.',
    status: 'Discovery only', links: [{ label: 'GitHub repository', type: 'Repository', url: 'https://github.com/LilianBertrand/Risk_Management_Dashboard' }],
  },
  {
    id: 'monte-carlo-risk-engine', name: 'Monte Carlo Risk Engine', module: 'PRT', category: 'Risk Library Candidate',
    description: 'Correlated Monte Carlo, VaR/CVaR and stress-testing reference. Not integrated.',
    status: 'Discovery only', links: [{ label: 'GitHub repository', type: 'Repository', url: 'https://github.com/mattjackson7/monte-carlo-risk-engine' }],
  },
]

export interface SnapshotRow {
  name: string
  module_key: string
  category: string
  status: string
  url: string
}

export const SNAPSHOT_ROWS: SnapshotRow[] = RESOURCES.map(resource => ({
  name: resource.name,
  module_key: resource.module,
  category: resource.category,
  status: resource.status,
  url: resource.links[0]?.url ?? '',
}))

export interface DemoRun {
  id: string
  task: string
  module: ModuleKey
  schedule: string
  lastRun: string
  status: 'Success' | 'Failed' | 'Pending'
}

export const DEMO_RUNS: DemoRun[] = [
  { id: 'DEMO-RUN-001', task: 'Daily Market Data Refresh', module: 'PDAT', schedule: 'Daily · 18:00 Asia/Shanghai', lastRun: 'Sample timestamp', status: 'Success' },
  { id: 'DEMO-RUN-002', task: 'Weekly Factor Evaluation', module: 'PAAT', schedule: 'Monday · 09:00 Asia/Shanghai', lastRun: 'Sample timestamp', status: 'Success' },
  { id: 'DEMO-RUN-003', task: 'Portfolio Risk Snapshot', module: 'PRT', schedule: 'Daily · 20:00 Asia/Shanghai', lastRun: 'Not run · sample', status: 'Pending' },
]

export interface QueryRecord extends Record<string, unknown> {
  name?: string
  module_key?: string
  category?: string
  status?: string
  url?: string
}

export function runSnapshotQuery(
  sql: string,
  resources: CatalogResource[] = RESOURCES,
  contributions: Record<string, unknown>[] = [],
): { columns: string[]; rows: QueryRecord[]; message?: string } {
  const query = sql.trim().replace(/;$/, '')
  if (!/^select\\s+/i.test(query)) throw new Error('Catalog SQL mode is read-only. Only SELECT statements are supported.')
  if (/\\b(insert|update|delete|drop|alter|create|replace|attach|detach|pragma|vacuum|load_extension|union|join)\\b/i.test(query)) {
    throw new Error('Write, schema, extension, JOIN and UNION operations are blocked in catalog snapshot mode.')
  }
  const tableMatch = query.match(/\\bfrom\\s+([a-z_]+)/i)
  const table = tableMatch?.[1]?.toLowerCase()
  let rows: QueryRecord[]
  if (table === 'resources' || table === 'v_module_catalog') {
    rows = resources.map(resource => ({
      item_id: resource.id, name: resource.name, module_key: resource.module,
      modules: resource.modules?.join(', ') ?? resource.module,
      category: resource.category, status: resource.status,
      url: resource.links[0]?.url ?? '', links_count: resource.links.length,
      description: resource.description,
    }))
  } else if (table === 'v_module_catalog_links' || table === 'v_catalog_links') {
    rows = resources.flatMap(resource => resource.links.map(link => ({
      item_id: resource.id, display_name: resource.name,
      module_key: resource.module, link_type: link.type, label: link.label, url: link.url,
    })))
  } else if (table === 'v_module_research_papers' || table === 'research_publication') {
    rows = resources.filter(resource => resource.publication).map(resource => ({
      item_id: resource.id, title: resource.publication!.title,
      authors_text: resource.publication!.authors, publication_year: resource.publication!.year,
      venue: resource.publication!.venue, abstract_summary: resource.publication!.summary,
      ssrn_id: resource.publication!.ssrn, nber_wp_id: resource.publication!.nber,
      module_key: resource.modules?.join(', ') ?? resource.module,
      url: resource.links.find(link => link.type === 'Paper')?.url ?? '',
    }))
  } else if (table === 'v_contribution_history' || table === 'contribution_record') {
    rows = contributions as QueryRecord[]
  } else {
    throw new Error('Unknown catalog view. Try resources, v_module_catalog_links, v_module_research_papers or v_contribution_history.')
  }
  const moduleMatch = query.match(/\\bmodule_key\\s*=\\s*'?(PDAT|PAAT|PCPT|PRT|PET)'?/i)
  const searchMatch = query.match(/\\b(?:name|display_name|title|contributor_login)\\s+like\\s+'%([^']+)%'/i)
  const equalsMatch = query.match(/\\b(?:contributor_login|item_id)\\s*=\\s*'([^']+)'/i)
  const limitMatch = query.match(/\\blimit\\s+(\\d+)/i)
  if (moduleMatch) rows = rows.filter(row => String(row.module_key ?? '').toUpperCase().includes(moduleMatch[1].toUpperCase()))
  if (searchMatch) rows = rows.filter(row => Object.values(row).some(value => String(value ?? '').toLowerCase().includes(searchMatch[1].toLowerCase())))
  if (equalsMatch) rows = rows.filter(row => Object.values(row).some(value => String(value ?? '').toLowerCase() === equalsMatch[1].toLowerCase()))
  const order = query.match(/\\border\\s+by\\s+([a-z_]+)(?:\\s+(asc|desc))?/i)
  if (order) {
    const key = order[1]
    const direction = order[2]?.toLowerCase() === 'desc' ? -1 : 1
    rows.sort((a,b) => String(a[key] ?? '').localeCompare(String(b[key] ?? ''), undefined, { numeric: true }) * direction)
  }
  if (limitMatch) rows = rows.slice(0, Math.min(500, Math.max(1, Number(limitMatch[1]))))
  const columns = rows.length ? Object.keys(rows[0]) : []
  return { columns, rows, message: `Read-only query executed against the live-fetched DSH Quant catalog snapshot (${rows.length} rows). This is a curated SELECT subset, not a full SQLite engine.` }
}
