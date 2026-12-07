import { describe, expect, it } from 'vitest'
import { detectAnomalies } from './anomalies'

describe('detectAnomalies', () => {
  it('安定した系列では何も検出しない', () => {
    expect(
      detectAnomalies(
        ['2020', '2021', '2022', '2023', '2024', '2025'],
        [100, 101, 102, 103, 104, 105]
      )
    ).toEqual([])
  })

  it('分布から大きく外れた変化を検出する', () => {
    const anomalies = detectAnomalies(
      ['2020', '2021', '2022', '2023', '2024', '2025'],
      [100, 101, 102, 103, 104, 10]
    )
    expect(anomalies).toHaveLength(1)
    expect(anomalies[0].label).toBe('2025')
    expect(anomalies[0].score).toBeLessThan(-3.5)
  })

  it('短すぎる系列では検出しない', () => {
    expect(detectAnomalies(['2024', '2025'], [100, 10])).toEqual([])
  })

  it('変化がすべて同じ系列ではゼロ除算しない', () => {
    expect(
      detectAnomalies(['2020', '2021', '2022', '2023'], [100, 200, 300, 400])
    ).toEqual([])
  })
})
