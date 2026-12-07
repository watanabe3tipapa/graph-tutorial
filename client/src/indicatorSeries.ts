import type { CatalogIndicator, NormalizedIndicator } from './types'
import { cycleLabel } from './indicatorCatalog'

const DASHBOARD_ENDPOINT =
  'https://dashboard.e-stat.go.jp/api/1.0/Json/getData'
const REQUEST_TIMEOUT_MS = 30000
const ALL_REGION_CODES = ['00000', ...Array.from({ length: 47 }, (_, i) =>
  String((i + 1) * 1000).padStart(5, '0')
)]

export const PREFECTURES: { code: string; name: string }[] = [
  { code: '01000', name: '北海道' },
  { code: '02000', name: '青森県' },
  { code: '03000', name: '岩手県' },
  { code: '04000', name: '宮城県' },
  { code: '05000', name: '秋田県' },
  { code: '06000', name: '山形県' },
  { code: '07000', name: '福島県' },
  { code: '08000', name: '茨城県' },
  { code: '09000', name: '栃木県' },
  { code: '10000', name: '群馬県' },
  { code: '11000', name: '埼玉県' },
  { code: '12000', name: '千葉県' },
  { code: '13000', name: '東京都' },
  { code: '14000', name: '神奈川県' },
  { code: '15000', name: '新潟県' },
  { code: '16000', name: '富山県' },
  { code: '17000', name: '石川県' },
  { code: '18000', name: '福井県' },
  { code: '19000', name: '山梨県' },
  { code: '20000', name: '長野県' },
  { code: '21000', name: '岐阜県' },
  { code: '22000', name: '静岡県' },
  { code: '23000', name: '愛知県' },
  { code: '24000', name: '三重県' },
  { code: '25000', name: '滋賀県' },
  { code: '26000', name: '京都府' },
  { code: '27000', name: '大阪府' },
  { code: '28000', name: '兵庫県' },
  { code: '29000', name: '奈良県' },
  { code: '30000', name: '和歌山県' },
  { code: '31000', name: '鳥取県' },
  { code: '32000', name: '島根県' },
  { code: '33000', name: '岡山県' },
  { code: '34000', name: '広島県' },
  { code: '35000', name: '山口県' },
  { code: '36000', name: '徳島県' },
  { code: '37000', name: '香川県' },
  { code: '38000', name: '愛媛県' },
  { code: '39000', name: '高知県' },
  { code: '40000', name: '福岡県' },
  { code: '41000', name: '佐賀県' },
  { code: '42000', name: '長崎県' },
  { code: '43000', name: '熊本県' },
  { code: '44000', name: '大分県' },
  { code: '45000', name: '宮崎県' },
  { code: '46000', name: '鹿児島県' },
  { code: '47000', name: '沖縄県' },
]

const PREFECTURE_NAME_BY_CODE = new Map(
  PREFECTURES.map((prefecture) => [prefecture.code, prefecture.name])
)

const MAX_POINTS_BY_CYCLE: Record<string, number> = {
  '1': 120,
  '2': 60,
  '3': 50,
  '4': 50,
}

export interface ParsedTime {
  label: string
  sortKey: number
}

export function parseTime(time: string): ParsedTime | null {
  let match = /^(\d{4})CY00$/.exec(time)
  if (match) {
    return { label: match[1], sortKey: Number(match[1]) * 100 }
  }
  match = /^(\d{4})FY00$/.exec(time)
  if (match) {
    return { label: `${match[1]}年度`, sortKey: Number(match[1]) * 100 }
  }
  match = /^(\d{4})(\d{2})00$/.exec(time)
  if (match) {
    return {
      label: `${match[1]}-${match[2]}`,
      sortKey: Number(match[1]) * 100 + Number(match[2]),
    }
  }
  match = /^(\d{4})(\d)Q00$/.exec(time)
  if (match) {
    return {
      label: `${match[1]} Q${match[2]}`,
      sortKey: Number(match[1]) * 10 + Number(match[2]),
    }
  }
  return null
}

function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const num = Number(String(value).replace(/,/g, ''))
  return Number.isFinite(num) ? num : null
}

function extractValues(json: unknown): Record<string, string>[] {
  const root = json as {
    GET_STATS?: {
      STATISTICAL_DATA?: { DATA_INF?: { DATA_OBJ?: unknown } }
    }
  }
  const dataInf = root.GET_STATS?.STATISTICAL_DATA?.DATA_INF
  if (!dataInf?.DATA_OBJ) {
    return []
  }
  const rows = Array.isArray(dataInf.DATA_OBJ)
    ? dataInf.DATA_OBJ
    : [dataInf.DATA_OBJ]
  return rows
    .map((row) =>
      row && typeof row === 'object' && 'VALUE' in row
        ? (row as { VALUE?: Record<string, string> }).VALUE
        : undefined
    )
    .filter((value): value is Record<string, string> => Boolean(value))
}

interface SeriesRow {
  label: string
  sortKey: number
  value: number
}

function pickNationalRows(values: Record<string, string>[]): SeriesRow[] {
  const candidates = values.filter((value) => Boolean(parseTime(value['@time'])))
  let selected = candidates.filter((value) => value['@regionCode'] === '00000')
  if (selected.length === 0) {
    selected = candidates.filter((value) => value['@regionRank'] === '2')
  }
  if (selected.length === 0) {
    const rankOneCodes = new Set(
      candidates
        .filter((value) => value['@regionRank'] === '1')
        .map((value) => value['@regionCode'])
    )
    if (rankOneCodes.size === 1) {
      selected = candidates.filter((value) => value['@regionRank'] === '1')
    }
  }

  const byKey = new Map<number, SeriesRow>()
  for (const value of selected) {
    const parsed = parseTime(value['@time'])
    const num = toNumber(value['$'])
    if (!parsed || num === null) continue
    byKey.set(parsed.sortKey, {
      label: parsed.label,
      sortKey: parsed.sortKey,
      value: num,
    })
  }
  return [...byKey.values()].sort((a, b) => a.sortKey - b.sortKey)
}

function pickPrefectureRows(values: Record<string, string>[]) {
  const byTime = new Map<number, { label: string; data: Map<string, number> }>()
  for (const value of values) {
    const parsed = parseTime(value['@time'])
    const name = PREFECTURE_NAME_BY_CODE.get(value['@regionCode'])
    const num = toNumber(value['$'])
    if (!parsed || !name || num === null) continue
    const entry = byTime.get(parsed.sortKey) ?? {
      label: parsed.label,
      data: new Map<string, number>(),
    }
    entry.data.set(name, num)
    byTime.set(parsed.sortKey, entry)
  }
  const latest = [...byTime.entries()].sort((a, b) => b[0] - a[0])[0]
  if (!latest || latest[1].data.size < 2) {
    return null
  }
  const rows = [...latest[1].data.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
  return {
    year: latest[1].label,
    labels: rows.map((row) => row.label),
    data: rows.map((row) => row.value),
  }
}

export function normalizeDashboardSeries(
  json: unknown,
  indicator: CatalogIndicator,
  cycle: string
): NormalizedIndicator | null {
  const values = extractValues(json)
  const nationalRows = pickNationalRows(values)
  if (nationalRows.length === 0) {
    return null
  }
  const maxPoints = MAX_POINTS_BY_CYCLE[cycle] ?? 50
  const limitedRows = nationalRows.slice(-maxPoints)
  const prefectures = pickPrefectureRows(values)
  const unit = indicator.units.join(' / ')

  return {
    id: indicator.code,
    code: indicator.code,
    name: indicator.name,
    unit,
    period: cycleLabel(cycle),
    description: indicator.description,
    cycle,
    cycleName: cycleLabel(cycle),
    statNames: indicator.statNames,
    national: {
      labels: limitedRows.map((row) => row.label),
      data: limitedRows.map((row) => row.value),
    },
    prefectures,
  }
}

const seriesCache = new Map<string, NormalizedIndicator>()

export async function fetchIndicatorSeries(
  indicator: CatalogIndicator,
  cycle: string
): Promise<NormalizedIndicator> {
  const cacheKey = `${indicator.code}:${cycle}`
  const cached = seriesCache.get(cacheKey)
  if (cached) {
    return cached
  }

  const params = new URLSearchParams({
    Lang: 'JP',
    IndicatorCode: indicator.code,
    Cycle: cycle,
    IsSeasonalAdjustment: '1',
    RegionCode: ALL_REGION_CODES.join(','),
  })
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    const response = await fetch(`${DASHBOARD_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
    })
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }
    const json = await response.json()
    const status = json?.GET_STATS?.RESULT?.status
    if (status && status !== '0') {
      throw new Error(
        json?.GET_STATS?.RESULT?.errorMsg ?? `API エラー（${status}）`
      )
    }
    const normalized = normalizeDashboardSeries(json, indicator, cycle)
    if (!normalized) {
      throw new Error('この指標・周期の全国データを取得できませんでした')
    }
    seriesCache.set(cacheKey, normalized)
    return normalized
  } finally {
    clearTimeout(timer)
  }
}

export function clearSeriesCache(): void {
  seriesCache.clear()
}
