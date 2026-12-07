import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import Home from './components/Home'
import PopulationView from './components/PopulationView'
import StatsView from './components/StatsView'
import Catalog from './components/Catalog'
import Guide from './components/Guide'
import Usage from './components/Usage'
import Quality from './components/Quality'
import { currentHashTab, readHashParams, setHash } from './hash'

export type Tab =
  | 'home'
  | 'population'
  | 'stats'
  | 'catalog'
  | 'guide'
  | 'usage'
  | 'quality'

export type StatsMode = 'featured' | 'explore'

const TABS: { id: Tab; label: string }[] = [
  { id: 'home', label: 'ホーム' },
  { id: 'population', label: 'デモ' },
  { id: 'stats', label: '統計で見る' },
  { id: 'catalog', label: 'EBPMカタログ' },
  { id: 'guide', label: '実践ガイド' },
  { id: 'usage', label: '導入する' },
  { id: 'quality', label: 'データ品質・仕組み' },
]

function initialTab(): Tab {
  const h = currentHashTab()
  return TABS.some((t) => t.id === h) ? (h as Tab) : 'home'
}

function initialStatsMode(): StatsMode {
  return currentHashTab() === 'stats' && readHashParams().get('mode') === 'explore'
    ? 'explore'
    : 'featured'
}

function App() {
  const [tab, setTab] = useState<Tab>(initialTab)
  const [statsMode, setStatsMode] = useState<StatsMode>(initialStatsMode)
  const first = useRef(true)

  useEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    setHash(
      tab,
      tab === 'stats' && statsMode === 'explore' ? { mode: 'explore' } : undefined
    )
  }, [tab, statsMode])

  useEffect(() => {
    const el = document.getElementById(`tab-${tab}`)
    el?.scrollIntoView?.({ block: 'nearest', inline: 'center' })
  }, [tab])

  const navigate = (nextTab: Tab, nextStatsMode?: StatsMode) => {
    if (nextStatsMode) setStatsMode(nextStatsMode)
    setTab(nextTab)
  }

  const onTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, id: Tab) => {
    const idx = TABS.findIndex((t) => t.id === id)
    let next: Tab | null = null
    if (e.key === 'ArrowRight') next = TABS[(idx + 1) % TABS.length].id
    else if (e.key === 'ArrowLeft') next = TABS[(idx - 1 + TABS.length) % TABS.length].id
    else if (e.key === 'Home') next = TABS[0].id
    else if (e.key === 'End') next = TABS[TABS.length - 1].id
    if (next) {
      e.preventDefault()
      setTab(next)
      document.getElementById(`tab-${next}`)?.focus()
    }
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main-content">
        本文へスキップ
      </a>

      <header className="notebook-header">
        <div className="brand">
          <span className="logo">graph-tutorial</span>
          <span className="logo-sub">Evidence-Based Policy Making</span>
        </div>
        <div className="header-actions">
          <span className="version-chip">v0.6.1</span>
          <a
            className="header-link"
            href="https://github.com/watanabe3tipapa/graph-tutorial"
            target="_blank"
            rel="noreferrer"
          >
            GitHub ↗
          </a>
        </div>
      </header>

      <div className="leaf-tabs" role="tablist" aria-label="メインナビゲーション">
        {TABS.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            aria-controls={`panel-${t.id}`}
            tabIndex={tab === t.id ? 0 : -1}
            className={tab === t.id ? 'leaf-tab active' : 'leaf-tab'}
            onClick={() => setTab(t.id)}
            onKeyDown={(e) => onTabKeyDown(e, t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <main className="notebook" id="main-content">
        <div className="binder-holes" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="leaf">
          <section
            key={tab}
            id={`panel-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            tabIndex={0}
          >
            {tab === 'home' && <Home onNavigate={navigate} />}
            {tab === 'population' && <PopulationView />}
            {tab === 'stats' && (
              <StatsView mode={statsMode} onModeChange={setStatsMode} />
            )}
            {tab === 'catalog' && <Catalog />}
            {tab === 'guide' && <Guide onNavigate={navigate} />}
            {tab === 'usage' && <Usage />}
            {tab === 'quality' && <Quality />}
          </section>
        </div>
      </main>

      <footer className="site-footer">
        <div className="site-footer-brand">
          <strong>graph-tutorial</strong>
          <span>データを集め、根拠を可視化する。</span>
        </div>
        <div className="site-footer-links">
          <a
            href="https://github.com/watanabe3tipapa/graph-tutorial"
            target="_blank"
            rel="noreferrer"
          >
            GitHub
          </a>
          <a href="https://dashboard.e-stat.go.jp/" target="_blank" rel="noreferrer">
            統計ダッシュボード
          </a>
          <a
            href="http://www.incompleteideas.net/IncIdeas/BitterLesson.html"
            target="_blank"
            rel="noreferrer"
          >
            The Bitter Lesson
          </a>
        </div>
      </footer>
    </div>
  )
}

export default App
