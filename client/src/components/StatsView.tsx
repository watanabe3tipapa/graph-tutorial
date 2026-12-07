import type { StatsMode } from '../App'
import FeaturedIndicators from './FeaturedIndicators'
import IndicatorExplorer from './IndicatorExplorer'

interface Props {
  mode: StatsMode
  onModeChange: (mode: StatsMode) => void
}

function StatsView({ mode, onModeChange }: Props) {
  return (
    <section className="leaf-content">
      <span className="eyebrow">Statistics</span>
      <h1>統計で見る</h1>
      <p>
        人口だけでなく、少子化・雇用・賃金・子育てなど、EBPMの議論で参照される指標を
        同じ画面で比較できます。主要指標のスナップショットと、統計ダッシュボードの
        全指標を検索する探索モードを切り替えてください。
      </p>

      <div className="segment-switch" role="group" aria-label="統計の表示モード">
        <button
          type="button"
          className={mode === 'featured' ? 'segment-btn active' : 'segment-btn'}
          aria-pressed={mode === 'featured'}
          onClick={() => onModeChange('featured')}
        >
          主要指標
        </button>
        <button
          type="button"
          className={mode === 'explore' ? 'segment-btn active' : 'segment-btn'}
          aria-pressed={mode === 'explore'}
          onClick={() => onModeChange('explore')}
        >
          全指標を検索
        </button>
      </div>

      {mode === 'featured' ? <FeaturedIndicators /> : <IndicatorExplorer />}
    </section>
  )
}

export default StatsView
