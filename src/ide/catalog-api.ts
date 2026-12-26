import type { CatalogResource, ModuleKey } from './catalog'

export interface CatalogContribution {
  contribution_id: number
  contributor_login: string
  pull_request_number: number
  pull_request_url: string
  contribution_title: string
  contribution_type: string
  target_release: string | null
  contribution_status: string
  attribution_status: string
  merged_at: string | null
  feature_summary: string
  validation_evidence_url: string | null
  modules: string | null
}

export interface CatalogModuleRelease {
  module_key: string
  module_name: string
  version: string | null
  release_status: string | null
  merge_commit_sha: string | null
  source_pr_url: string | null
  ci_run_url: string | null
  capability_summary: string | null
  merged_at: string | null
  published_at: string | null
}

export interface CatalogSnapshot {
  schema_version: string
  generated_at: string
  source_commit: string | null
  source_repository: string
  summary: {
    resource_items: number
    catalog_entries: number
    links: number
    modules: number
    contributions: number
    publications: number
    collections: { collection: string; count: number }[]
  }
  resources: CatalogResource[]
  contributions: CatalogContribution[]
  module_releases: CatalogModuleRelease[]
}

const CATALOG_URL = 'https://raw.githubusercontent.com/pengpengyi92/dsh-quant/master/database/catalog.json'

function moduleKeys(resource: Record<string, unknown>): ModuleKey[] {
  const links = Array.isArray(resource.modules) ? resource.modules as { module_key?: string }[] : []
  return links.map(link => link.module_key).filter((key): key is ModuleKey =>
    key === 'PDAT' || key === 'PAAT' || key === 'PCPT' || key === 'PRT' || key === 'PET')
}

function linkType(type: string): CatalogResource['links'][number]['type'] {
  const value = type.toUpperCase()
  if (value.includes('PAPER') || value.includes('WORKING_PAPER')) return 'Paper'
  if (value.includes('REPOSITORY') || value.includes('GITHUB')) return 'Repository'
  if (value.includes('API')) return 'API Docs'
  if (value.includes('WEBSITE') || value.includes('ENDPOINT')) return 'Website'
  return 'Documentation'
}

export async function fetchCatalogSnapshot(signal?: AbortSignal): Promise<CatalogSnapshot> {
  const response = await fetch(CATALOG_URL, { cache: 'no-store', signal, headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error(`DSH Quant catalog returned HTTP ${response.status}`)
  const raw = await response.json() as Record<string, unknown>
  if (!Array.isArray(raw.resources) || !Array.isArray(raw.contributions) || !Array.isArray(raw.module_releases)) {
    throw new Error('Catalog snapshot is missing required resource, contribution or release collections')
  }
  const resources = (raw.resources as Record<string, unknown>[]).map(item => {
    const modules = moduleKeys(item)
    const entries = Array.isArray(item.entries) ? item.entries as Record<string, unknown>[] : []
    const links = Array.isArray(item.links) ? item.links as Record<string, unknown>[] : []
    const publication = item.publication as Record<string, unknown> | null
    const firstEntry = entries[0] ?? {}
    const notes = entries.map(entry => typeof entry.notes === 'string' ? entry.notes : '').filter(Boolean)
    const description = typeof publication?.abstract_summary === 'string' ? publication.abstract_summary
      : notes[0] ?? (typeof item.item_type === 'string' ? item.item_type : 'Public resource catalog record')
    const integration = entries.map(entry => String(entry.integration_status ?? '')).find(Boolean) ?? ''
    const status = integration === 'BUILT_IN' || integration === 'RUNTIME_VERIFIED' ? 'Built in'
      : integration.includes('DISCOVERY') || integration === 'LISTED_ONLY' ? 'Discovery only'
      : integration === 'GUIDE_ONLY' || integration === 'LINK_ONLY' ? 'Reference'
      : item.item_type === 'data-sdk' ? 'Public SDK' : 'Catalogued'
    const mappedLinks = links.map(link => ({
      label: String(link.label ?? link.url ?? 'Resource link'),
      type: linkType(String(link.link_type ?? '')),
      url: String(link.url ?? ''),
    })).filter(link => /^https?:\/\//i.test(link.url))
    const firstModule = modules[0] ?? 'UNASSIGNED'
    return {
      id: String(item.id),
      name: String(item.name),
      module: firstModule,
      modules,
      category: String(firstEntry.category ?? item.item_type ?? 'Public Resource'),
      description,
      status,
      links: mappedLinks,
      publication: publication ? {
        title: String(publication.title ?? item.name),
        authors: String(publication.authors_text ?? ''),
        year: Number(publication.publication_year ?? 0),
        venue: String(publication.venue ?? ''),
        summary: String(publication.abstract_summary ?? ''),
        ssrn: String(publication.ssrn_id ?? ''),
        nber: String(publication.nber_wp_id ?? ''),
      } : undefined,
      entries,
      access: item.access ?? null,
    } as CatalogResource
  })
  return {
    schema_version: String(raw.schema_version ?? 'unknown'),
    generated_at: String(raw.generated_at ?? ''),
    source_commit: typeof raw.source_commit === 'string' ? raw.source_commit : null,
    source_repository: String(raw.source_repository ?? 'https://github.com/pengpengyi92/dsh-quant'),
    summary: raw.summary as CatalogSnapshot['summary'],
    resources,
    contributions: raw.contributions as CatalogContribution[],
    module_releases: raw.module_releases as CatalogModuleRelease[],
  }
}
