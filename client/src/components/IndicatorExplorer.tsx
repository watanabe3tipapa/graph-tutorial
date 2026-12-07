import { useEffect, useMemo, useState } from 'react'
import FreshnessBadge from './FreshnessBadge'
import IndicatorChart from './IndicatorChart'
import { fetchIndicatorCatalog } from '../api'
import { detectAnomalies } from '../anomalies'
import { downloadCsv } from '../download'
import {
  countCatalogMatches,
  cycleLabel,
  indicatorMetaLabel,
  preferredCycle,
  searchCatalog,
} from '../indicatorCatalog'
import { fetchIndicatorSeries } from '../indicatorSeries'
import type {
  CatalogIndicator,
  IndicatorCatalogResponse,
  NormalizedIndicator,
} from '../types'

type ViewMode = 'national' | 'prefecture'

// 検索の入口を空にしないためのクイック選択。探索自体は全指標を対象にする。
const FEATURED_CODES = [
  '0201010000000010000',
  '0203010010000020010',
  '0301010000020020010',
  '0301020001000010010',
  '0302140000000010010',
  '1503060701000010010',
]

function IndicatorExplorer() {
  const [catalog, setCatalog] = useState<IndicatorCatalogResponse | null>(null)
  const [catalogError, setCatalogError] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [cycleFilter, setCycleFilter] = useState('all')
  const [requirePrefecture, setRequirePrefecture] = useState(false)
  const [selected, setSelected] = useState<CatalogIndicator | null>(null)
  const [cycle, setCycle] = useState('3')
  const [series, setSeries] = useState<NormalizedIndicator | null>(null)
  const [loading, setLoading] = useState(false)
  const [seriesError, setSeriesError] = useState<string | null>(null)
  const [view, setView] = useState<ViewMode>('national')

  useEffect(() => {
    fetchIndicatorCatalog()
      .then(setCatalog)
      .catch((error: unknown) => {
        setCatalogError(
          error instanceof Error
            ? error.message
            : '指標カタログの読み込みに失敗しました'
        )
      })
  }, [])

  const results = useMemo(() => {
    if (!catalog) return []
    return searchCatalog(catalog.indicators, query, {
      cycle: cycleFilter,
      requirePrefecture,
      limit: 50,
    })
  }, [catalog, query, cycleFilter, requirePrefecture])

  const totalMatches = useMemo(() => {
    if (!catalog) return 0
    return countCatalogMatches(catalog.indicators, query, {
      cycle: cycleFilter,
      requirePrefecture,
    })
  }, [catalog, query, cycleFilter, requirePrefecture])

  const hasFilters = query.trim() !== '' || cycleFilter !== 'all' || requirePrefecture

  const featured = useMemo(() => {
    if (!catalog) return []
    return FEATURED_CODES.map((code) =>
      catalog.indicators.find((indicator) => indicator.code === code)
    ).filter((indicator): indicator is CatalogIndicator => Boolean(indicator))
  }, [catalog])

  useEffect(() => {
    if (!selected) {
      setSeries(null)
      return
    }
    let cancelled = false
    setSeries(null)
    setLoading(true)
    setSeriesError(null)
    fetchIndicatorSeries(selected, cycle)
      .then((result) => {
        if (!cancelled) {
          setSeries(result)
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setSeriesError(
            error instanceof Error ? error.message : '時系列データの取得に失敗しました'
          )
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false)
        }
      })
    return () => {
      cancelled = true
    }
  }, [selected, cycle])

  const selectIndicator = (indicator: CatalogIndicator) => {
    setSelected(indicator)
    setCycle(preferredCycle(indicator))
    setView('national')
  }

  useEffect(() => {
    if (selected && !selected.prefectureCycles.includes(cycle)) {
      setView('national')
    }
  }, [selected, cycle])

  const anomalies = useMemo(() => {
    if (!series) return []
    return detectAnomalies(series.national.labels, series.national.data)
  }, [series])

  const canUsePrefecture = Boolean(
    selected?.prefectureCycles.includes(cycle) && series?.prefectures
  )

  const exportCsv = () => {
    if (!series) return
    if (view === 'prefecture' && series.prefectures) {
      const rows: (string | number)[][] = [
        ['順位', '都道府県', `${series.name}（${series.unit}）`],
      ]
      series.prefectures.labels.forEach((label, i) => {
        rows.push([i + 1, label, series.prefectures!.data[i]])
      })
      downloadCsv(`indicator-${series.code}-prefectures.csv`, rows)
      return
    }
    const rows: (string | number)[][] = [
      [series.period, `${series.name}（${series.unit}）`],
    ]
    series.national.labels.forEach((label, i) => {
      rows.push([label, series.national.data[i]])
    })
    downloadCsv(`indicator-${series.code}.csv`, rows)
  }

  if (catalogError) {
    return (
      <p className="error">
        指標カタログの読み込みに失敗しました: {catalogError}
      </p>
    )
  }
  if (!catalog) {
    return <p>指標カタログを読み込み中...</p>
  }

  return (
    <div className="explorer" data-testid="indicator-explorer">
      <div className="conclusion">
        <strong>設計:</strong> 指標を手作業で列挙せず、統計ダッシュボードの
        全{catalog.indicatorCount.toLocaleString()}指標のメタデータを一括取得し、
        検索と統計処理で選びます。人間の知識で候補を固定するのではなく、
        計算で探索範囲を広げる方が、長期的に新しい問いに追随できます
        （The Bitter Lesson）。
      </div>
      <p className="badge">
        指標カタログ: {catalog.indicatorCount.toLocaleString()}件
        {catalog.isLive ? '（API取得）' : '（静的スナップショット）'}
      </p>
      <FreshnessBadge collectedAt={catalog.collectedAt} />

      <div className="explorer-controls">
        <label className="filter-block explorer-search">
          <span>キーワード検索</span>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="例: 出生率、待機児童、最低賃金、面積"
            aria-label="指標を検索"
          />
        </label>
        <label className="filter-block">
          <span>周期</span>
          <select
            value={cycleFilter}
            onChange={(event) => setCycleFilter(event.target.value)}
            aria-label="周期フィルタ"
          >
            <option value="all">すべて</option>
            <option value="3">年次</option>
            <option value="4">年度</option>
            <option value="2">四半期</option>
            <option value="1">月次</option>
          </select>
        </label>
        <label className="checkbox">
          <input
            type="checkbox"
            checked={requirePrefecture}
            onChange={(event) => setRequirePrefecture(event.target.checked)}
          />
          都道府県データあり
        </label>
        {hasFilters && (
          <button
            type="button"
            className="explorer-clear"
            onClick={() => {
              setQuery('')
              setCycleFilter('all')
              setRequirePrefecture(false)
            }}
          >
            条件をクリア
          </button>
        )}
      </div>

      {featured.length > 0 && (
        <div className="explorer-featured">
          <span>クイック選択:</span>
          {featured.map((indicator) => (
            <button
              key={indicator.code}
              type="button"
              className={
                selected?.code === indicator.code
                  ? 'explorer-chip active'
                  : 'explorer-chip'
              }
              onClick={() => {
                setQuery('')
                selectIndicator(indicator)
              }}
              aria-label={`クイック選択: ${indicator.name}`}
            >
              {indicator.name}
            </button>
          ))}
        </div>
      )}

      <div className="explorer-layout">
        <div className="explorer-results" data-testid="explorer-results">
          <p className="range-info" aria-live="polite">
            {catalog.indicatorCount.toLocaleString()}指標中{' '}
            {totalMatches.toLocaleString()}件が該当
            {totalMatches > results.length && `（上位${results.length}件を表示）`}
          </p>
          {results.length === 0 ? (
            <p className="note">
              該当する指標がありません。キーワードや絞り込み条件を変えてください。
            </p>
          ) : (
            <ul className="explorer-list">
              {results.map((indicator) => (
                <li key={indicator.code}>
                  <button
                    type="button"
                    className={
                      selected?.code === indicator.code
                        ? 'explorer-item active'
                        : 'explorer-item'
                    }
                    onClick={() => selectIndicator(indicator)}
                    aria-label={indicator.name}
                    title={indicator.code}
                  >
                    <span className="explorer-item-name">{indicator.name}</span>
                    <span className="explorer-item-meta">
                      {indicatorMetaLabel(indicator)}
                    </span>
                    <span className="explorer-item-cycles">
                      {indicator.nationalCycles.map(cycleLabel).join(' / ')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="explorer-detail" aria-busy={loading}>
          {!selected ? (
            <div className="explorer-empty">
              <h2>指標を選んでください</h2>
              <p>
                左の検索結果から指標を選ぶと、統計ダッシュボードAPIから
                全国時系列と都道府県ランキングを取得します。
              </p>
              <p className="explorer-empty-hint">
                検索例: 出生率 / 待機児童 / 最低賃金 / 面積 / 有効求人倍率
              </p>
            </div>
          ) : (
            <>
              <h2>{selected.name}</h2>
              <p className="explorer-code">指標コード: {selected.code}</p>
              <p className="explorer-meta">{indicatorMetaLabel(selected)}</p>
              {selected.description && (
                <p className="note">{selected.description}</p>
              )}

              <div className="range-controls">
                {selected.nationalCycles.length > 1 && (
                  <label className="filter-block">
                    <span>周期</span>
                    <select
                      value={cycle}
                      onChange={(event) => setCycle(event.target.value)}
                      aria-label="表示周期"
                    >
                      {selected.nationalCycles.map((item) => (
                        <option key={item} value={item}>
                          {cycleLabel(item)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <div className="segment-switch" role="group" aria-label="表示範囲">
                  <button
                    type="button"
                    className={
                      view === 'national' ? 'segment-btn active' : 'segment-btn'
                    }
                    aria-pressed={view === 'national'}
                    onClick={() => setView('national')}
                  >
                    全国の時系列
                  </button>
                  <button
                    type="button"
                    className={
                      view === 'prefecture' ? 'segment-btn active' : 'segment-btn'
                    }
                    aria-pressed={view === 'prefecture'}
                    onClick={() => setView('prefecture')}
                    disabled={!canUsePrefecture}
                    title={
                      canUsePrefecture
                        ? '最新期間の都道府県別ランキングを表示します'
                        : 'この指標・周期には都道府県データがありません'
                    }
                  >
                    都道府県ランキング
                  </button>
                </div>
                <button
                  className="export-btn"
                  onClick={exportCsv}
                  disabled={!series}
                  aria-label="CSV ダウンロード"
                >
                  CSV 出力
                </button>
              </div>

              {loading && (
                <div className="explorer-skeleton" aria-live="polite">
                  <span className="skeleton-bar wide" />
                  <span className="skeleton-bar" />
                  <span className="skeleton-bar short" />
                  <p>統計ダッシュボードAPIから取得中...</p>
                </div>
              )}
              {seriesError && (
                <p className="error">時系列データの取得に失敗しました: {seriesError}</p>
              )}

              {!loading && series && view === 'national' && (
                <>
                  <IndicatorChart
                    indicator={series}
                    mode="national"
                    labels={series.national.labels}
                    data={series.national.data}
                  />
                  {anomalies.length > 0 && (
                    <div className="anomaly-box" data-testid="anomaly-box">
                      <strong>統計的に大きな変化:</strong>{' '}
                      系列自身の変化量分布（中央値・MAD）から、
                      通常と異なる変化を検出しました。
                      <ul>
                        {anomalies.map((anomaly) => (
                          <li key={anomaly.label}>
                            <span
                              className={
                                anomaly.change >= 0
                                  ? 'anomaly-tag up'
                                  : 'anomaly-tag down'
                              }
                            >
                              {anomaly.change >= 0 ? '急増' : '急減'}
                            </span>{' '}
                            {anomaly.label}:{' '}
                            {anomaly.value.toLocaleString('ja-JP')}
                            {series.unit}（前回比{' '}
                            {anomaly.change > 0 ? '+' : ''}
                            {anomaly.change.toLocaleString('ja-JP')}、
                            z={anomaly.score.toFixed(1)}）
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  <h3>時系列データ</h3>
                  <div className="table-scroll explorer-table">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>{series.period}</th>
                          <th>
                            {series.name}（{series.unit}）
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {series.national.labels.map((label, i) => (
                          <tr key={label}>
                            <td>{label}</td>
                            <td>{series.national.data[i].toLocaleString('ja-JP')}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              {!loading && series && view === 'prefecture' && series.prefectures && (
                <>
                  <IndicatorChart
                    indicator={series}
                    mode="prefecture"
                    labels={series.prefectures.labels}
                    data={series.prefectures.data}
                  />
                  <h3>都道府県ランキング（{series.prefectures.year}）</h3>
                  <div className="table-scroll explorer-table">
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>順位</th>
                          <th>都道府県</th>
                          <th>
                            {series.name}（{series.unit}）
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {series.prefectures.labels.map((label, i) => (
                          <tr key={label}>
                            <td>{i + 1}</td>
                            <td>{label}</td>
                            <td>
                              {series.prefectures!.data[i].toLocaleString('ja-JP')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}

              <p className="source">
                出典: {catalog.source}
                {catalog.sourceUrl && (
                  <>
                    {' '}
                    <a href={catalog.sourceUrl} target="_blank" rel="noreferrer">
                      統計ダッシュボード
                    </a>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}

export default IndicatorExplorer
