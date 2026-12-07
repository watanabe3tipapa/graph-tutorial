import { describe, expect, it } from 'vitest'
import {
  countCatalogMatches,
  coverageLabel,
  preferredCycle,
  searchCatalog,
} from './indicatorCatalog'
import type { CatalogIndicator } from './types'

function indicator(overrides: Partial<CatalogIndicator>): CatalogIndicator {
  const base: CatalogIndicator = {
    code: '0000000000000000000',
    name: 'テスト指標',
    shortName: '',
    description: '',
    units: ['人'],
    statNames: ['テスト統計'],
    cycles: ['3'],
    nationalCycles: ['3'],
    prefectureCycles: [],
    regionRanks: ['2'],
    fromDate: '2000CY00',
    toDate: '9999CY00',
    ...overrides,
  }
  if (!overrides.nationalCycles) {
    base.nationalCycles = [...base.cycles]
  }
  if (!overrides.prefectureCycles && base.regionRanks.includes('3')) {
    base.prefectureCycles = [...base.cycles]
  }
  return base
}

const catalog = [
  indicator({
    code: '0203010010000020010',
    name: '合計特殊出生率',
    description: '少子化を読むための出生率',
    cycles: ['3'],
    regionRanks: ['2', '3'],
  }),
  indicator({
    code: '1503060701000010010',
    name: '保育所等利用待機児童数',
    description: '子育て支援の指標',
    cycles: ['3'],
    regionRanks: ['2', '3'],
  }),
  indicator({
    code: '0301010000020020010',
    name: '完全失業率',
    description: '雇用の指標',
    cycles: ['3'],
    nationalCycles: ['3'],
    prefectureCycles: [],
    regionRanks: ['2'],
  }),
  indicator({
    code: '0703010601010030000',
    name: '消費者物価指数（前年同月比）',
    description: '物価の指標',
    cycles: ['1'],
    regionRanks: ['2'],
  }),
]

describe('searchCatalog', () => {
  it('指標名の部分一致で検索できる', () => {
    const results = searchCatalog(catalog, '出生')
    expect(results.map((item) => item.name)).toContain('合計特殊出生率')
  })

  it('複数トークンは AND 条件で絞り込む', () => {
    const results = searchCatalog(catalog, '保育 児童')
    expect(results).toHaveLength(1)
    expect(results[0].name).toBe('保育所等利用待機児童数')
  })

  it('周期フィルタで月次指標に絞り込める', () => {
    const results = searchCatalog(catalog, '', { cycle: '1' })
    expect(results).toHaveLength(1)
    expect(results[0].cycles).toContain('1')
  })

  it('都道府県データありでフィルタできる', () => {
    const results = searchCatalog(catalog, '', { requirePrefecture: true })
    expect(results.every((item) => item.regionRanks.includes('3'))).toBe(true)
    expect(results).toHaveLength(2)
  })

  it('空クエリでは地域・期間の広い指標を上位に置く', () => {
    const results = searchCatalog(catalog, '')
    expect(results[0].regionRanks).toContain('3')
    expect(results[results.length - 1].regionRanks).not.toContain('3')
  })

  it('該当件数は表示上限の影響を受けない', () => {
    expect(searchCatalog(catalog, '', { limit: 1 })).toHaveLength(1)
    expect(countCatalogMatches(catalog, '')).toBe(catalog.length)
    expect(countCatalogMatches(catalog, '出生')).toBe(1)
    expect(countCatalogMatches(catalog, '', { cycle: '1' })).toBe(1)
  })
})

describe('preferredCycle / coverageLabel', () => {
  it('年次を最優先し、なければ年度・四半期・月次の順に選ぶ', () => {
    expect(preferredCycle(indicator({ cycles: ['1', '3'] }))).toBe('3')
    expect(preferredCycle(indicator({ cycles: ['1', '4'] }))).toBe('4')
    expect(preferredCycle(indicator({ cycles: ['2'] }))).toBe('2')
    expect(preferredCycle(indicator({ cycles: ['1'] }))).toBe('1')
  })

  it('収録期間を読みやすい形式にする', () => {
    expect(coverageLabel(indicator({ fromDate: '1975CY00', toDate: '9999CY00' }))).toBe(
      '1975–現在'
    )
    expect(coverageLabel(indicator({ fromDate: '2000FY00', toDate: '2024FY00' }))).toBe(
      '2000–2024'
    )
  })
})
