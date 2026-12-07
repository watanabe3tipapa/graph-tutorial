export interface Anomaly {
  label: string
  value: number
  change: number
  score: number
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

/**
 * 前回値からの変化量を中央値・MADで標準化し、統計的に大きすぎる変化を検出する。
 * 分野固有の閾値（「人口は10M〜500M」など）を埋め込まず、系列自身の分布だけを使う。
 */
export function detectAnomalies(
  labels: string[],
  data: number[],
  threshold = 3.5
): Anomaly[] {
  const length = Math.min(labels.length, data.length)
  if (length < 4) {
    return []
  }

  const changes: { label: string; value: number; change: number }[] = []
  for (let i = 1; i < length; i++) {
    const change = data[i] - data[i - 1]
    if (Number.isFinite(change)) {
      changes.push({ label: labels[i], value: data[i], change })
    }
  }
  if (changes.length < 3) {
    return []
  }

  const values = changes.map((row) => row.change)
  const center = median(values)
  const mad = median(values.map((value) => Math.abs(value - center)))
  let scale = mad * 1.4826
  if (scale === 0) {
    const meanAbsDev =
      values.reduce((sum, value) => sum + Math.abs(value - center), 0) /
      values.length
    scale = meanAbsDev * 1.2533
  }
  if (scale === 0) {
    return []
  }

  return changes
    .map((row) => ({
      ...row,
      score: (row.change - center) / scale,
    }))
    .filter((row) => Math.abs(row.score) >= threshold)
    .sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
    .slice(0, 5)
}
