import type { CatalogIndicator } from './types'

export const CYCLE_LABELS: Record<string, string> = {
  '1': '月次',
  '2': '四半期',
  '3': '年次',
  '4': '年度',
}

export const REGION_RANK_LABELS: Record<string, string> = {
  '1': '国',
  '2': '全国',
  '3': '都道府県',
  '4': '市区町村',
}

export interface CatalogSearchOptions {
  cycle?: string
  requirePrefecture?: boolean
  limit?: number
}

function searchableText(indicator: CatalogIndicator): string {
  return [
    indicator.name,
    indicator.shortName,
    indicator.code,
    ...indicator.statNames,
    indicator.description,
  ]
    .join(' ')
    .toLowerCase()
}

function scoreIndicator(
  indicator: CatalogIndicator,
  query: string,
  tokens: string[]
): number {
  if (tokens.length === 0) {
    // 空クエリでは「幅広い地域・長い期間・説明を持つ指標」を上位に置く。
    // 特定の指標名を埋め込まず、メタデータの構造だけから並べる。
    let score = 0
    if (indicator.prefectureCycles.length > 0) score += 30
    if (indicator.nationalCycles.length > 0) score += 20
    if (indicator.nationalCycles.includes('3')) score += 15
    if (indicator.description) score += 10
    if (indicator.statNames.length > 0) score += 5
    return score
  }

  const text = searchableText(indicator)
  if (!tokens.every((token) => text.includes(token))) {
    return 0
  }

  const name = indicator.name.toLowerCase()
  let score = 0
  if (name === query) {
    score += 120
  } else if (name.startsWith(query)) {
    score += 80
  } else if (name.includes(query)) {
    score += 60
  }
  if (indicator.shortName.toLowerCase().includes(query)) {
    score += 25
  }
  if (indicator.statNames.some((stat) => stat.toLowerCase().includes(query))) {
    score += 20
  }
  if (indicator.description.toLowerCase().includes(query)) {
    score += 10
  }
  for (const token of tokens) {
    if (name.includes(token)) score += 10
    if (indicator.statNames.some((stat) => stat.toLowerCase().includes(token))) {
      score += 4
    }
  }
  return score
}

export function searchCatalog(
  indicators: CatalogIndicator[],
  query: string,
  options: CatalogSearchOptions = {}
): CatalogIndicator[] {
  const normalizedQuery = query.trim().toLowerCase()
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean)
  const limit = options.limit ?? 50

  return indicators
    .filter((indicator) => indicator.nationalCycles.length > 0)
    .filter(
      (indicator) =>
        !options.cycle ||
        options.cycle === 'all' ||
        indicator.nationalCycles.includes(options.cycle)
    )
    .filter(
      (indicator) =>
        !options.requirePrefecture || indicator.prefectureCycles.length > 0
    )
    .map((indicator) => ({
      indicator,
      score: scoreIndicator(indicator, normalizedQuery, tokens),
    }))
    .filter((row) => tokens.length === 0 || row.score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        a.indicator.name.localeCompare(b.indicator.name, 'ja')
    )
    .slice(0, limit)
    .map((row) => row.indicator)
}

export function preferredCycle(indicator: CatalogIndicator): string {
  const order = ['3', '4', '2', '1']
  const available =
    indicator.nationalCycles.length > 0
      ? indicator.nationalCycles
      : indicator.cycles
  return order.find((cycle) => available.includes(cycle)) ?? available[0] ?? '3'
}

export function cycleLabel(cycle: string): string {
  return CYCLE_LABELS[cycle] ?? cycle
}

export function regionRankLabel(rank: string): string {
  return REGION_RANK_LABELS[rank] ?? rank
}

export function coverageLabel(indicator: CatalogIndicator): string {
  const from = /^\d{4}/.exec(indicator.fromDate)?.[0]
  const to = /^\d{4}/.exec(indicator.toDate)?.[0]
  if (!from && !to) return '期間不明'
  const end = to && Number(to) < 9000 ? to : '現在'
  return `${from ?? '?'}–${end}`
}

export function indicatorMetaLabel(indicator: CatalogIndicator): string {
  const parts = [
    indicator.statNames[0] ?? '統計調査不明',
    coverageLabel(indicator),
    indicator.units.join(' / ') || '単位不明',
  ]
  if (indicator.prefectureCycles.length > 0) {
    parts.push('都道府県')
  }
  return parts.join(' ・ ')
}
