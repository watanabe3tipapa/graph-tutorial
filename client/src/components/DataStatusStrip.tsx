import { useCallback, useEffect, useState } from 'react'
import {
  fetchIndicatorCatalog,
  fetchIndicators,
  fetchPopulation,
  fetchRepos,
} from '../api'
import type {
  IndicatorCatalogResponse,
  IndicatorsResponse,
  PopulationData,
  ReposResponse,
} from '../types'
import type { StatsMode, Tab } from '../App'

function formatDate(iso: string | undefined): string {
  if (!iso) return '-'
  const d = new Date(iso)
  return isNaN(d.getTime()) ? '-' : d.toISOString().slice(0, 10)
}

interface Props {
  onNavigate: (tab: Tab, statsMode?: StatsMode) => void
}

function DataStatusStrip({ onNavigate }: Props) {
  const [population, setPopulation] = useState<PopulationData | null>(null)
  const [repos, setRepos] = useState<ReposResponse | null>(null)
  const [indicators, setIndicators] = useState<IndicatorsResponse | null>(null)
  const [catalog, setCatalog] = useState<IndicatorCatalogResponse | null>(null)

  const load = useCallback(() => {
    fetchPopulation().then(setPopulation).catch(() => setPopulation(null))
    fetchRepos().then(setRepos).catch(() => setRepos(null))
    fetchIndicators().then(setIndicators).catch(() => setIndicators(null))
    fetchIndicatorCatalog().then(setCatalog).catch(() => setCatalog(null))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const period =
    population && population.labels.length > 0
      ? `${population.labels[0]}–${population.labels[population.labels.length - 1]}`
      : '-'

  return (
    <div className="data-status-strip">
      <button
        type="button"
        className="data-status-item"
        onClick={() => onNavigate('population')}
      >
        <span className="data-status-label">人口</span>
        <span className="data-status-value">
          {population ? (population.isLive ? '最新データ' : '静的スナップショット') : '読込中'}
        </span>
        <span className="data-status-meta">
          対象: {period} / 取得: {formatDate(population?.collectedAt)}
        </span>
      </button>
      <button
        type="button"
        className="data-status-item"
        onClick={() => onNavigate('stats', 'featured')}
      >
        <span className="data-status-label">主要指標</span>
        <span className="data-status-value">
          {indicators
            ? `${indicators.indicators.length}指標 / ${indicators.isLive ? '最新' : '静的'}`
            : '読込中'}
        </span>
        <span className="data-status-meta">取得: {formatDate(indicators?.collectedAt)}</span>
      </button>
      <button
        type="button"
        className="data-status-item"
        onClick={() => onNavigate('stats', 'explore')}
      >
        <span className="data-status-label">全指標カタログ</span>
        <span className="data-status-value">
          {catalog
            ? `${catalog.indicatorCount.toLocaleString()}指標 / ${catalog.isLive ? '最新' : '静的'}`
            : '読込中'}
        </span>
        <span className="data-status-meta">取得: {formatDate(catalog?.collectedAt)}</span>
      </button>
      <button
        type="button"
        className="data-status-item"
        onClick={() => onNavigate('catalog')}
      >
        <span className="data-status-label">EBPM OSS</span>
        <span className="data-status-value">
          {repos ? `${repos.repos.length}件 / ${repos.isLive ? '最新' : '静的'}` : '読込中'}
        </span>
        <span className="data-status-meta">取得: {formatDate(repos?.collectedAt)}</span>
      </button>
      <button className="source-link" onClick={() => onNavigate('quality')}>
        出典と更新方法
      </button>
    </div>
  )
}

export default DataStatusStrip
