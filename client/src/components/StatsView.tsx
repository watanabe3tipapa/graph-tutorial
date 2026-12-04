import { useEffect, useMemo, useState } from 'react'
import FreshnessBadge from './FreshnessBadge'
import IndicatorChart from './IndicatorChart'
import { fetchIndicators } from '../api'
import { downloadCsv } from '../download'
import type { IndicatorsResponse } from '../types'

type ViewMode = 'national' | 'prefecture'

function StatsView() {
  const [data, setData] = useState<IndicatorsResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState('')
  const [view, setView] = useState<ViewMode>('national')
  const [startIdx, setStartIdx] = useState(0)
  const [endIdx, setEndIdx] = useState(0)

  useEffect(() => {
    fetchIndicators()
      .then((d) => {
        setData(d)
        setSelectedId(d.indicators[0]?.id ?? '')
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : '統計指標の取得に失敗しました')
      })
  }, [])

  const indicator = useMemo(
    () => data?.indicators.find((item) => item.id === selectedId) ?? null,
    [data, selectedId]
  )

  useEffect(() => {
    if (!indicator) return
    setStartIdx(0)
    setEndIdx(indicator.national.labels.length > 0 ? indicator.national.labels.length - 1 : 0)
    setView('national')
  }, [indicator])

  const lastIdx = indicator ? Math.max(indicator.national.labels.length - 1, 0) : 0
  const safeStartIdx = Math.min(startIdx, lastIdx)
  const safeEndIdx = Math.min(endIdx, lastIdx)

  const national = useMemo(() => {
    if (!indicator) return null
    const from = Math.min(safeStartIdx, safeEndIdx)
    const to = Math.max(safeStartIdx, safeEndIdx)
    return {
      labels: indicator.national.labels.slice(from, to + 1),
      data: indicator.national.data.slice(from, to + 1),
    }
  }, [indicator, safeStartIdx, safeEndIdx])

  const prefecture = useMemo(() => {
    if (!indicator?.prefectures) return null
    const rows = indicator.prefectures.labels
      .map((label, i) => ({ label, value: indicator.prefectures!.data[i] }))
      .sort((a, b) => b.value - a.value)
    return {
      labels: rows.map((row) => row.label),
      data: rows.map((row) => row.value),
    }
  }, [indicator])

  const exportCsv = () => {
    if (!indicator) return
    if (view === 'prefecture' && prefecture) {
      const rows: (string | number)[][] = [
        ['順位', '都道府県', `${indicator.name}（${indicator.unit}）`],
      ]
      prefecture.labels.forEach((label, i) => {
        rows.push([i + 1, label, prefecture.data[i]])
      })
      downloadCsv(`japan-${indicator.id}-prefectures.csv`, rows)
      return
    }
    if (!national) return
    const rows: (string | number)[][] = [
      [indicator.period, `${indicator.name}（${indicator.unit}）`],
    ]
    national.labels.forEach((label, i) => {
      rows.push([label, national.data[i]])
    })
    downloadCsv(`japan-${indicator.id}.csv`, rows)
  }

  if (error) {
    return <p className="error">エラー: {error}</p>
  }
  if (!data || !indicator || !national) {
    return <p>読み込み中...</p>
  }

  const canUsePrefecture = Boolean(indicator.prefectures)

  return (
    <section className="leaf-content">
      <h1>統計で見る</h1>
      <p>
        人口だけでなく、少子化・雇用・賃金・子育てなど、EBPMの議論で参照される主要指標を
        同じ画面で比較できます。指標を選び、全国の時系列と都道府県ランキングを切り替えてください。
      </p>
      <p className="badge" data-testid="indicators-badge">
        {data.isLive
          ? '統計ダッシュボードAPIの最新データを表示中'
          : '静的スナップショットを表示中（ローカルで収集すると最新になります）'}
      </p>
      <FreshnessBadge collectedAt={data.collectedAt} />

      <div className="range-controls">
        <label className="filter-block">
          <span>指標</span>
          <select
            value={selectedId}
            onChange={(e) => {
              const nextId = e.target.value
              const nextIndicator = data.indicators.find((item) => item.id === nextId)
              setSelectedId(nextId)
              setStartIdx(0)
              setEndIdx(
                nextIndicator && nextIndicator.national.labels.length > 0
                  ? nextIndicator.national.labels.length - 1
                  : 0
              )
              setView('national')
            }}
            aria-label="指標"
          >
            {data.indicators.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <div className="segment-switch" role="group" aria-label="表示範囲">
          <button
            type="button"
            className={view === 'national' ? 'segment-btn active' : 'segment-btn'}
            aria-pressed={view === 'national'}
            onClick={() => setView('national')}
          >
            全国の時系列
          </button>
          <button
            type="button"
            className={view === 'prefecture' ? 'segment-btn active' : 'segment-btn'}
            aria-pressed={view === 'prefecture'}
            onClick={() => setView('prefecture')}
            disabled={!canUsePrefecture}
            title={
              canUsePrefecture
                ? '最新年の都道府県別ランキングを表示します'
                : 'この指標は都道府県別データがありません'
            }
          >
            都道府県ランキング
          </button>
        </div>

        {view === 'national' && (
          <>
            <label className="filter-block">
              <span>開始{indicator.period}</span>
              <select
                value={indicator.national.labels[safeStartIdx]}
                onChange={(e) => setStartIdx(indicator.national.labels.indexOf(e.target.value))}
                aria-label={`開始${indicator.period}`}
              >
                {indicator.national.labels.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className="filter-block">
              <span>終了{indicator.period}</span>
              <select
                value={indicator.national.labels[safeEndIdx]}
                onChange={(e) => setEndIdx(indicator.national.labels.indexOf(e.target.value))}
                aria-label={`終了${indicator.period}`}
              >
                {indicator.national.labels.map((label) => (
                  <option key={label} value={label}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <span className="range-info">
              {national.labels[0]} 〜 {national.labels[national.labels.length - 1]}（
              {national.labels.length}
              {indicator.period}分）
            </span>
          </>
        )}

        {view === 'prefecture' && indicator.prefectures && (
          <span className="range-info">
            {indicator.prefectures.year}年の最新値（47都道府県）
          </span>
        )}

        <button className="export-btn" onClick={exportCsv} aria-label="CSV ダウンロード">
          CSV 出力
        </button>
      </div>

      <p className="note">{indicator.description}</p>

      {view === 'national' ? (
        <>
          <IndicatorChart
            indicator={indicator}
            mode="national"
            labels={national.labels}
            data={national.data}
          />
          <h2>{indicator.period}別データ</h2>
          <table className="data-table" data-testid="indicator-table">
            <thead>
              <tr>
                <th>{indicator.period}</th>
                <th>
                  {indicator.name}（{indicator.unit}）
                </th>
              </tr>
            </thead>
            <tbody>
              {national.labels.map((label, i) => (
                <tr key={label}>
                  <td>{label}</td>
                  <td>{national.data[i].toLocaleString('ja-JP')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      ) : (
        prefecture && (
          <>
            <IndicatorChart
              indicator={indicator}
              mode="prefecture"
              labels={prefecture.labels}
              data={prefecture.data}
            />
            <h2>都道府県ランキング</h2>
            <div className="table-scroll">
              <table className="data-table" data-testid="prefecture-table">
                <thead>
                  <tr>
                    <th>順位</th>
                    <th>都道府県</th>
                    <th>
                      {indicator.name}（{indicator.unit}）
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {prefecture.labels.map((label, i) => (
                    <tr key={label}>
                      <td>{i + 1}</td>
                      <td>{label}</td>
                      <td>{prefecture.data[i].toLocaleString('ja-JP')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )
      )}

      <p className="source">
        出典: {data.source}
        {data.sourceUrl && (
          <>
            {' '}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer">
              統計ダッシュボード
            </a>
          </>
        )}
      </p>
      {data.credit && <p className="note">{data.credit}</p>}
    </section>
  )
}

export default StatsView
