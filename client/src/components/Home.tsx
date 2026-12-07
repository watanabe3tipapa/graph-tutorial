import type { StatsMode, Tab } from '../App'
import CapabilityBadge from './CapabilityBadge'
import DataStatusStrip from './DataStatusStrip'

interface Props {
  onNavigate: (tab: Tab, statsMode?: StatsMode) => void
}

function Home({ onNavigate }: Props) {
  return (
    <section className="leaf-content">
      <div className="hero">
        <div className="hero-copy">
          <span className="eyebrow">Evidence pipeline for EBPM</span>
          <h1>EBPMのためのデータ探索・可視化スターター</h1>
          <p className="hero-lead">
            日本の人口・少子化・雇用などの主要指標と EBPM 関連 OSS を、出典と更新日を
            確認しながら探索できます。統計ダッシュボードの全5,828指標を検索し、任意の
            系列をその場で可視化。データを集めるだけでなく、政策の問いを立てて効果を
            確かめるための実践ガイドも同梱しています。
          </p>

          <div className="home-ctas">
            <button
              className="export-btn home-cta primary"
              onClick={() => onNavigate('stats', 'explore')}
            >
              全指標を検索する
            </button>
            <button
              className="export-btn home-cta secondary"
              onClick={() => onNavigate('population')}
            >
              人口推移をみる
            </button>
            <button
              className="export-btn home-cta secondary"
              onClick={() => onNavigate('catalog')}
            >
              EBPM OSSを探す
            </button>
            <button
              className="export-btn home-cta secondary"
              onClick={() => onNavigate('guide')}
            >
              EBPMの進め方
            </button>
            <button
              className="export-btn home-cta secondary"
              onClick={() => onNavigate('usage')}
            >
              ローカルで動かす
            </button>
          </div>

          <p className="hero-footnote">
            <span className="status-dot" aria-hidden="true" />
            閲覧・検索・CSV/JSON出力はブラウザですぐ試せます。収集・更新はローカル版で実行します。
          </p>
        </div>

        <aside className="hero-panel" aria-label="このサイトの特徴">
          <div className="hero-panel-head">
            <CapabilityBadge kind="demo" />
            <span>公開デモ</span>
          </div>
          <dl className="hero-stats">
            <div className="hero-stat">
              <dt>検索できる指標</dt>
              <dd>5,828</dd>
            </div>
            <div className="hero-stat">
              <dt>主要指標</dt>
              <dd>10</dd>
            </div>
            <div className="hero-stat">
              <dt>異常検出</dt>
              <dd>中央値・MAD</dd>
            </div>
            <div className="hero-stat">
              <dt>データ更新</dt>
              <dd>自動収集</dd>
            </div>
          </dl>
          <p className="hero-panel-note">
            指標を手作業で列挙せず、計算で探索する。固定の値域ではなく、系列自身の分布から
            変化を捉えます。
          </p>
          <button className="source-link" onClick={() => onNavigate('quality')}>
            設計原則（The Bitter Lesson）を読む →
          </button>
        </aside>
      </div>

      <DataStatusStrip onNavigate={onNavigate} />

      <h2>このページでできること</h2>
      <div className="cards">
        <div className="card capability-card card-featured">
          <div className="card-badges">
            <CapabilityBadge kind="demo" />
            <span className="card-tag">NEW · v0.6.1</span>
          </div>
          <h3>全5,828指標から探す</h3>
          <p>
            キーワード検索で任意の統計系列に到達し、その場で取得・可視化します。
            変化量の分布から、統計的に大きな変化も検出します。
          </p>
          <button className="source-link" onClick={() => onNavigate('stats', 'explore')}>
            統計エクスプローラへ →
          </button>
        </div>
        <div className="card capability-card">
          <CapabilityBadge kind="demo" />
          <h3>人口推移を確認する</h3>
          <p>年代を絞り、グラフと表をCSVで出力できます。</p>
          <button className="source-link" onClick={() => onNavigate('population')}>
            人口デモへ →
          </button>
        </div>
        <div className="card capability-card">
          <CapabilityBadge kind="demo" />
          <h3>主要指標を比較する</h3>
          <p>出生率・失業率・賃金・待機児童などを、全国と都道府県で比較できます。</p>
          <button className="source-link" onClick={() => onNavigate('stats', 'featured')}>
            主要指標へ →
          </button>
        </div>
        <div className="card capability-card">
          <CapabilityBadge kind="demo" />
          <h3>EBPM OSSを探す</h3>
          <p>カテゴリ・言語・スター数で比較し、一覧を出力できます。</p>
          <button className="source-link" onClick={() => onNavigate('catalog')}>
            カタログへ →
          </button>
        </div>
        <div className="card capability-card">
          <CapabilityBadge kind="demo" />
          <h3>EBPMの進め方を学ぶ</h3>
          <p>ロジックモデル、相関と因果、データ源の選び方を整理しています。</p>
          <button className="source-link" onClick={() => onNavigate('guide')}>
            実践ガイドへ →
          </button>
        </div>
        <div className="card capability-card">
          <CapabilityBadge kind="local" />
          <h3>自分の環境で更新する</h3>
          <p>e-StatやGitHub APIをつなぎ、データ取得を自動化できます。</p>
          <button className="source-link" onClick={() => onNavigate('usage')}>
            導入手順へ →
          </button>
        </div>
      </div>

      <h2>公開デモとローカル版の違い</h2>
      <div className="table-scroll">
        <table className="env-table">
          <thead>
            <tr>
              <th>できること</th>
              <th>公開デモ</th>
              <th>ローカル版</th>
              <th>利用者の次の行動</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>人口推移の閲覧・期間絞り込み</td>
              <td><strong>利用可能</strong></td>
              <td><strong>利用可能</strong></td>
              <td>まず公開デモで試す</td>
            </tr>
            <tr>
              <td>主要指標（出生率・雇用・賃金など）の閲覧</td>
              <td><strong>利用可能</strong></td>
              <td><strong>利用可能</strong></td>
              <td>まず公開デモで試す</td>
            </tr>
            <tr>
              <td>全5,828指標の検索とオンデマンド取得</td>
              <td><strong>利用可能</strong></td>
              <td><strong>利用可能</strong></td>
              <td>関心のある指標を探す</td>
            </tr>
            <tr>
              <td>EBPMカタログの検索・出力</td>
              <td><strong>利用可能</strong></td>
              <td><strong>利用可能</strong></td>
              <td>まず公開デモで試す</td>
            </tr>
            <tr>
              <td>e-Stat/GitHubからの最新化</td>
              <td>利用不可</td>
              <td><strong>利用可能</strong></td>
              <td>最新データを使う</td>
            </tr>
            <tr>
              <td>定期収集・失敗監視</td>
              <td>利用不可</td>
              <td><strong>利用可能</strong></td>
              <td>運用を設定する</td>
            </tr>
            <tr>
              <td>収集ジョブの手動実行</td>
              <td>利用不可</td>
              <td>管理者のみ</td>
              <td>管理者向け手順を見る</td>
            </tr>
            <tr>
              <td>任意URLの情報収集</td>
              <td>公開停止中</td>
              <td>安全設計後に限定提供</td>
              <td>設計方針を見る</td>
            </tr>
          </tbody>
        </table>
      </div>
      <p className="note">
        公開デモは、機能を安全に試し、データの見え方を確認するためのものです。
        収集・更新・スケジューリングは、資格情報を管理できるご自身の環境で実行してください。
      </p>
    </section>
  )
}

export default Home
