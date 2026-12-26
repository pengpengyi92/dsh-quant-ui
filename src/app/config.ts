import {
  Database,
  FlaskConical,
  Boxes,
  ShieldCheck,
  Zap,
  LayoutDashboard,
  BookOpen,
  Users,
  Tags,
  Folder,
  Clock3,
  History,
  Settings2,
  TerminalSquare,
  ChartCandlestick,
  Table2,
} from 'lucide-react'
import { keys, type Module } from '../database/types'
export const modules = {
  PDAT: {
    title: 'Data',
    tab: 'Data Explorer',
    icon: Database,
    about: 'Providers, ingestion and data quality',
    tools: ['quant_market_fetch', 'quant_data_quality'],
  },
  PAAT: {
    title: 'Alpha',
    tab: 'Alpha Lab',
    icon: FlaskConical,
    about: 'Factors, signals and evaluation',
    tools: ['quant_factor_evaluate', 'quant_factor_neutralize'],
  },
  PCPT: {
    title: 'Model & Portfolio',
    tab: 'Model Lab',
    icon: Boxes,
    about: 'Models, backtests and portfolios',
    tools: ['quant_backtest', 'quant_walk_forward', 'quant_linear_model'],
  },
  PRT: {
    title: 'Risk',
    tab: 'Risk Lab',
    icon: ShieldCheck,
    about: 'VaR, drawdown and stress tests',
    tools: ['quant_risk', 'quant_drawdown', 'quant_option', 'quant_bond'],
  },
  PET: {
    title: 'Execution',
    tab: 'Execution Lab',
    icon: Zap,
    about: 'Order lifecycle and market making',
    tools: ['quant_execute_sim', 'quant_fund', 'quant_report'],
  },
}
export const pages = {
  dashboard: { title: 'Overview', tab: 'Dashboard', icon: LayoutDashboard },
  ...modules,
  database: { title: 'Database', tab: 'Data Explorer', icon: Table2 },
  sql: { title: 'SQL Editor', tab: 'SQL Editor', icon: TerminalSquare },
  charts: { title: 'Charts & Reports', tab: 'Charts & Reports', icon: ChartCandlestick },
  papers: { title: 'Research Papers', tab: 'Research Papers', icon: BookOpen },
  people: { title: 'Contributors', tab: 'Contributors', icon: Users },
  releases: { title: 'Module Releases', tab: 'Module Releases', icon: Tags },
  projects: { title: 'Projects', tab: 'Projects', icon: Folder },
  jobs: { title: 'Cron Jobs', tab: 'Cron Jobs', icon: Clock3 },
  history: { title: 'Run History', tab: 'Run History', icon: History },
  settings: { title: 'Settings', tab: 'Settings', icon: Settings2 },
}
export type Page = keyof typeof pages
export const isModule = (p: Page): p is Module => keys.some((k) => k === p)
export const sections: [string, readonly Page[]][] = [
  ['Workspace', ['dashboard', 'sql', 'charts']],
  ['Modules', keys],
  ['Catalog', ['database', 'papers', 'people', 'releases', 'projects']],
  ['Runtime', ['jobs', 'history']],
]
export function preference(key: string) {
  try {
    return (
      localStorage.getItem('dsh.' + key) ?? (key === 'theme' ? localStorage.getItem('dsh-quant-theme') : null)
    )
  } catch {
    return null
  }
}
export function remember(key: string, value: string) {
  try {
    localStorage.setItem('dsh.' + key, value)
  } catch {
    /* Private browsing */
  }
}
