import { describe, expect, it } from 'vitest'
import { normalizeDashboardSeries, parseTime } from './indicatorSeries'
import type { CatalogIndicator } from './types'

const indicator: CatalogIndicator = {
  code: '0201010000000010000',
  name: '総人口',
  shortName: '',
  description: 'テスト用',
  units: ['人'],
  statNames: ['人口推計'],
  cycles: ['3'],
  nationalCycles: ['3'],
  prefectureCycles: ['3'],
  regionRanks: ['2', '3'],
  fromDate: '1920CY00',
  toDate: '9999CY00',
}

function value(
  time: string,
  regionCode: string,
  regionRank: string,
  amount: number
) {
  return {
    VALUE: {
      '@time': time,
      '@regionCode': regionCode,
      '@regionRank': regionRank,
      '@unit': '090',
      $: String(amount),
    },
  }
}

describe('parseTime', () => {
  it('年・年度・月次・四半期を表示用ラベルに変換する', () => {
    expect(parseTime('2025CY00')).toEqual({ label: '2025', sortKey: 202500 })
    expect(parseTime('2024FY00')).toEqual({ label: '2024年度', sortKey: 202400 })
    expect(parseTime('20251000')).toEqual({ label: '2025-10', sortKey: 202510 })
    expect(parseTime('20251Q00')).toEqual({ label: '2025 Q1', sortKey: 20251 })
    expect(parseTime('invalid')).toBeNull()
  })
})

describe('normalizeDashboardSeries', () => {
  it('全国系列を時系列順に並べ、最新期間の都道府県を値の大きい順にする', () => {
    const json = {
      GET_STATS: {
        STATISTICAL_DATA: {
          DATA_INF: {
            DATA_OBJ: [
              value('2025CY00', '00000', '2', 90),
              value('2024CY00', '00000', '2', 100),
              value('2025CY00', '01000', '3', 20),
              value('2025CY00', '02000', '3', 10),
            ],
          },
        },
      },
    }

    const result = normalizeDashboardSeries(json, indicator, '3')
    expect(result).not.toBeNull()
    expect(result?.national.labels).toEqual(['2024', '2025'])
    expect(result?.national.data).toEqual([100, 90])
    expect(result?.prefectures?.year).toBe('2025')
    expect(result?.prefectures?.labels).toEqual(['北海道', '青森県'])
    expect(result?.prefectures?.data).toEqual([20, 10])
  })

  it('全国データが無い場合は null を返す', () => {
    const json = {
      GET_STATS: {
        STATISTICAL_DATA: {
          DATA_INF: {
            DATA_OBJ: [value('2025CY00', '01000', '3', 20)],
          },
        },
      },
    }
    expect(normalizeDashboardSeries(json, indicator, '3')).toBeNull()
  })

  it('長い系列は周期に応じて直近の点に絞る', () => {
    const dataObj = []
    for (let year = 1970; year <= 2025; year++) {
      dataObj.push(value(`${year}CY00`, '00000', '2', year))
    }
    const json = {
      GET_STATS: {
        STATISTICAL_DATA: { DATA_INF: { DATA_OBJ: dataObj } },
      },
    }
    const result = normalizeDashboardSeries(json, indicator, '3')
    expect(result?.national.labels).toHaveLength(50)
    expect(result?.national.labels[0]).toBe('1976')
    expect(result?.national.labels[49]).toBe('2025')
  })
})
