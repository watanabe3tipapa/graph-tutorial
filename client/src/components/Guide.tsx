import type { Tab } from '../App'

interface Props {
  onNavigate: (tab: Tab) => void
}

function Guide({ onNavigate }: Props) {
  return (
    <section className="leaf-content">
      <h1>EBPM実践ガイド</h1>
      <p>
        EBPM（Evidence-Based Policy Making）は、政策を「なんとなく」ではなく、
        目的と根拠を対応させて設計・検証・改善する営みです。
        このガイドは、データを集めて終わりにせず、政策の問いを立て、効果を確かめ、
        次の判断につなげるための実践手順をまとめたものです。
      </p>

      <div className="conclusion">
        <strong>要点:</strong> EBPMの成果物は「きれいなグラフ」ではなく、
        「なぜその施策が効果を生むと考えたのか」と「効果があったかをどう確かめたのか」が
        第三者が追跡できる状態です。データ・手法・判断を分けて記録することが出発点になります。
      </div>

      <h2>1. 実践の流れ</h2>
      <table className="env-table">
        <thead>
          <tr>
            <th>段階</th>
            <th>問い</th>
            <th>主な成果物</th>
            <th>このLPの対応</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>課題設定</td>
            <td>誰の、どの状態を、どう変えたいのか</td>
            <td>課題定義、ロジックモデル</td>
            <td>「統計で見る」で現状を確認</td>
          </tr>
          <tr>
            <td>指標設計</td>
            <td>何をもって「変わった」とみなすのか</td>
            <td>アウトプット指標、アウトカム指標</td>
            <td>指標の単位・定義・出典を明示</td>
          </tr>
          <tr>
            <td>データ収集</td>
            <td>一次資料はどこにあり、いつ更新されるのか</td>
            <td>データ定義書、取得手順</td>
            <td>自律コレクタとスモークテスト</td>
          </tr>
          <tr>
            <td>効果検証</td>
            <td>施策がなかったら、どうなっていたか</td>
            <td>反実仮想、推定結果、不確実性</td>
            <td>因果推論OSSをカタログ化</td>
          </tr>
          <tr>
            <td>改善</td>
            <td>継続・修正・撤退のどれを選ぶか</td>
            <td>政策改善の記録、次回の検証計画</td>
            <td>監査ログと鮮度バッジで履歴を残す</td>
          </tr>
        </tbody>
      </table>

      <h2>2. ロジックモデルで「効く理由」を描く</h2>
      <p>
        ロジックモデルは、施策がどのような因果の連鎖で成果に至るかを整理した図です。
        矢印を描くこと自体が目的ではなく、どの段階のデータを測るかを決めるための枠組みです。
      </p>
      <table className="env-table">
        <thead>
          <tr>
            <th>要素</th>
            <th>内容</th>
            <th>例（子育て支援）</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>インプット</td>
            <td>投入する資源</td>
            <td>予算、職員、施設</td>
          </tr>
          <tr>
            <td>アクティビティ</td>
            <td>実施する活動</td>
            <td>保育枠の拡大、相談窓口の開設</td>
          </tr>
          <tr>
            <td>アウトプット</td>
            <td>活動の直接の産物</td>
            <td>保育定員、相談件数</td>
          </tr>
          <tr>
            <td>アウトカム</td>
            <td>対象者の状態の変化</td>
            <td>待機児童数、就業継続率</td>
          </tr>
          <tr>
            <td>インパクト</td>
            <td>社会全体の長期的な変化</td>
            <td>出生率、地域の持続性</td>
          </tr>
        </tbody>
      </table>
      <p className="note">
        ロジックモデルは「エビデンスそのもの」ではありません。データを集め、効果を検証するための
        仮説の枠組みとして扱い、検証の結果に応じて更新します。
      </p>

      <h2>3. 相関と因果を分ける</h2>
      <p>
        「AとBが一緒に動く」ことは「AがBを引き起こした」ことを意味しません。
        政策評価で問うべきは、<strong>施策がなかった場合に結果がどうなっていたか</strong>
        （反実仮想）です。この反実仮想をデータで近似するのが因果推論です。
      </p>
      <table className="env-table">
        <thead>
          <tr>
            <th>手法</th>
            <th>使える場面</th>
            <th>主な前提・注意</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>RCT（ランダム化比較試験）</td>
            <td>施策の割当を無作為化できる</td>
            <td>最も強い設計。実施コスト・倫理・外部妥当性に注意</td>
          </tr>
          <tr>
            <td>DiD（差分の差分法）</td>
            <td>施策群と比較群の前後データがある</td>
            <td>平行トレンド仮定。施策と同時に起きた変化を分離できない</td>
          </tr>
          <tr>
            <td>SCM（合成制御法）</td>
            <td>単一の地域・事業の効果を見たい</td>
            <td>施策前の期間で対照地域を合成。事前期間の適合度に注意</td>
          </tr>
          <tr>
            <td>IV（操作変数法）</td>
            <td>内生性のある説明変数を扱う</td>
            <td>操作変数の除外制約を説明できるかが鍵</td>
          </tr>
          <tr>
            <td>RDD（回帰不連続設計）</td>
            <td>資格や予算の閾値がある</td>
            <td>閾値前後で他の要因が連続しているという仮定</td>
          </tr>
          <tr>
            <td>回帰調整</td>
            <td>観測できる交絡変数が多い</td>
            <td>観測できない交絡は残る。因果効果の主張には限界</td>
          </tr>
        </tbody>
      </table>
      <p>
        どの手法も、結果の解釈には「対象集団・時期・制度」の条件が付きます。
        海外や他地域の成功例をそのまま持ち込むのではなく、条件の違いを確認することが重要です。
      </p>

      <h2>4. データ源ガイド</h2>
      <p>
        日本では、政府統計・自治体オープンデータ・民間データを組み合わせて政策の現状を把握できます。
        取得先ごとに、更新頻度・粒度・利用条件が異なるため、出典と取得日をセットで記録します。
      </p>
      <table className="env-table">
        <thead>
          <tr>
            <th>データ源</th>
            <th>向いている用途</th>
            <th>注意点</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <a href="https://www.e-stat.go.jp/" target="_blank" rel="noreferrer">
                e-Stat（政府統計の総合窓口）
              </a>
            </td>
            <td>国勢調査・人口推計・経済センサスなど詳細な政府統計</td>
            <td>API利用にはアプリケーションIDが必要。統計表ごとに定義を確認</td>
          </tr>
          <tr>
            <td>
              <a href="https://dashboard.e-stat.go.jp/" target="_blank" rel="noreferrer">
                統計ダッシュボード
              </a>
            </td>
            <td>人口・雇用・賃金など主要指標の時系列と地域比較</td>
            <td>APIキー不要・CORS対応。約6,000系列に絞られた主要指標</td>
          </tr>
          <tr>
            <td>RESAS</td>
            <td>地域経済・産業・観光などの可視化</td>
            <td>
              サイトは継続していますが、
              <a
                href="https://opendata.resas-portal.go.jp/docs/api/v1/index.html"
                target="_blank"
                rel="noreferrer"
              >
                RESAS APIは2025年3月24日に提供終了
              </a>
              。代替はe-Stat等
            </td>
          </tr>
          <tr>
            <td>自治体オープンデータ</td>
            <td>住民基本台帳、施設、行政サービス利用実績など</td>
            <td>自治体ごとに形式・更新頻度・ライセンスが異なる</td>
          </tr>
          <tr>
            <td>
              <a href="https://info.gbiz.go.jp/" target="_blank" rel="noreferrer">
                gBizINFO
              </a>
            </td>
            <td>企業情報・補助金・調達などの法人データ</td>
            <td>法人番号との名寄せが必要</td>
          </tr>
          <tr>
            <td>
              <a href="https://www.reinfolib.mlit.go.jp/" target="_blank" rel="noreferrer">
                不動産情報ライブラリ
              </a>
            </td>
            <td>地価・不動産取引などの地理空間データ</td>
            <td>地域コード・座標系の統一に注意</td>
          </tr>
        </tbody>
      </table>

      <h2>5. KPIとEBPMは何が違うのか</h2>
      <p>
        KPIは「進捗を把握するための指標」、EBPMは「政策の因果効果を確かめる考え方」です。
        両者は代替関係ではなく、役割が違います。KPIで現状をモニタリングし、
        必要な場面で因果推論による効果検証を行う、という組み合わせが実務的です。
      </p>
      <p>
        注意すべきは、KPIの達成が政策の効果を自動的に証明するわけではないことです。
        目標値を決めて達成度を測るだけでは、施策がなかった場合との比較が抜け落ちます。
      </p>

      <h2>6. よくある落とし穴</h2>
      <ul>
        <li>
          <strong>チェリーピッキング</strong>: 都合の良いデータだけを選び、政策の正当化に使う。
          事前に指標と分析方法を決めておくことが予防になります。
        </li>
        <li>
          <strong>形骸化</strong>: ロジックモデルやレビューシートの作成が目的化し、政策改善につながらない。
        </li>
        <li>
          <strong>マスタデータの軽視</strong>: 組織ごとにコード体系が異なり、結合に膨大な手作業が発生する。
        </li>
        <li>
          <strong>内製能力が残らない</strong>: 外部委託でダッシュボードを作っても、更新・検証の手順が
          組織に残らなければ、時間とともに使われなくなる。
        </li>
        <li>
          <strong>相関を因果と誤認する</strong>: 交絡変数を確認せずに「施策の効果」と結論づける。
        </li>
      </ul>

      <h2>7. このLPでできること</h2>
      <p>
        このLPは、EBPMのすべてを代替するものではありません。データを集め、出典と鮮度を保ちながら
        可視化し、分析手法の入口を示す「スターター」です。
      </p>
      <div className="home-ctas">
        <button className="export-btn home-cta" onClick={() => onNavigate('stats')}>
          主要指標をみる
        </button>
        <button className="export-btn home-cta" onClick={() => onNavigate('catalog')}>
          因果推論OSSを探す
        </button>
        <button className="export-btn home-cta" onClick={() => onNavigate('quality')}>
          データ品質の考え方
        </button>
      </div>

      <h2>出典・参考リンク</h2>
      <ul>
        <li>
          <a
            href="https://www.cao.go.jp/others/kichou/ebpm/ebpm.html"
            target="_blank"
            rel="noreferrer"
          >
            内閣府におけるEBPMへの取組
          </a>
        </li>
        <li>
          <a href="https://www.gyoukaku.go.jp/ebpm/index.html" target="_blank" rel="noreferrer">
            EBPMの推進（内閣官房 行政改革・効率化推進事務局）
          </a>
        </li>
        <li>
          <a
            href="https://www.gyoukaku.go.jp/ebpm/shien/guidebook2.0_260901.pdf"
            target="_blank"
            rel="noreferrer"
          >
            EBPMガイドブック Ver 2.0（2026年9月）
          </a>
        </li>
        <li>
          <a
            href="https://www.soumu.go.jp/main_sosiki/hyouka/seisaku_n/seisaku_ebpm.html"
            target="_blank"
            rel="noreferrer"
          >
            総務省行政評価局が取り組むEBPM
          </a>
        </li>
        <li>
          <a href="https://www.stat.go.jp/dstart/" target="_blank" rel="noreferrer">
            Data StaRt（統計局 データ利活用支援）
          </a>
        </li>
        <li>
          <a href="https://ebpm.jp/" target="_blank" rel="noreferrer">
            EBPM.jp（政策的主張の根拠を追跡する試み）
          </a>
        </li>
        <li>
          <a
            href="https://github.com/CyberAgentAILab/EBPMDB"
            target="_blank"
            rel="noreferrer"
          >
            EBPMデータベース（GitHub）
          </a>
        </li>
      </ul>
    </section>
  )
}

export default Guide
