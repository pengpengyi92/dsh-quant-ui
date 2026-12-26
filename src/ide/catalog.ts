export type ModuleKey = 'PDAT' | 'PAAT' | 'PCPT' | 'PRT' | 'PET'

export interface CatalogLink {
  label: string
  type: 'Website' | 'Repository' | 'API Docs' | 'Paper' | 'Documentation'
  url: string
}

export interface CatalogResource {
  id: string
  name: string
  module: ModuleKey
  category: string
  description: string
  status: 'Reference' | 'Discovery only' | 'Public SDK'
  links: CatalogLink[]
}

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
