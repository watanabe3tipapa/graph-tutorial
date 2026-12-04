var DASHBOARD_ENDPOINT = 'https://dashboard.e-stat.go.jp/api/1.0/Json/getData';
var NATIONAL_CODE = '00000';
var MAX_NATIONAL_YEARS = 30;
var REQUEST_TIMEOUT_MS = 30000;

var PREFECTURES = [
  { code: '01000', name: '北海道' },
  { code: '02000', name: '青森県' },
  { code: '03000', name: '岩手県' },
  { code: '04000', name: '宮城県' },
  { code: '05000', name: '秋田県' },
  { code: '06000', name: '山形県' },
  { code: '07000', name: '福島県' },
  { code: '08000', name: '茨城県' },
  { code: '09000', name: '栃木県' },
  { code: '10000', name: '群馬県' },
  { code: '11000', name: '埼玉県' },
  { code: '12000', name: '千葉県' },
  { code: '13000', name: '東京都' },
  { code: '14000', name: '神奈川県' },
  { code: '15000', name: '新潟県' },
  { code: '16000', name: '富山県' },
  { code: '17000', name: '石川県' },
  { code: '18000', name: '福井県' },
  { code: '19000', name: '山梨県' },
  { code: '20000', name: '長野県' },
  { code: '21000', name: '岐阜県' },
  { code: '22000', name: '静岡県' },
  { code: '23000', name: '愛知県' },
  { code: '24000', name: '三重県' },
  { code: '25000', name: '滋賀県' },
  { code: '26000', name: '京都府' },
  { code: '27000', name: '大阪府' },
  { code: '28000', name: '兵庫県' },
  { code: '29000', name: '奈良県' },
  { code: '30000', name: '和歌山県' },
  { code: '31000', name: '鳥取県' },
  { code: '32000', name: '島根県' },
  { code: '33000', name: '岡山県' },
  { code: '34000', name: '広島県' },
  { code: '35000', name: '山口県' },
  { code: '36000', name: '徳島県' },
  { code: '37000', name: '香川県' },
  { code: '38000', name: '愛媛県' },
  { code: '39000', name: '高知県' },
  { code: '40000', name: '福岡県' },
  { code: '41000', name: '佐賀県' },
  { code: '42000', name: '長崎県' },
  { code: '43000', name: '熊本県' },
  { code: '44000', name: '大分県' },
  { code: '45000', name: '宮崎県' },
  { code: '46000', name: '鹿児島県' },
  { code: '47000', name: '沖縄県' }
];

var PREFECTURE_NAME_BY_CODE = PREFECTURES.reduce(function(map, pref) {
  map[pref.code] = pref.name;
  return map;
}, {});

var INDICATORS = [
  {
    id: 'population',
    code: '0201010000000010000',
    name: '総人口',
    unit: '人',
    cycle: 3,
    period: '年',
    description: '国勢調査を基準に、その後の出生・死亡・出入国などを反映して推計した総人口。'
  },
  {
    id: 'birth-rate',
    code: '0203010010000020010',
    name: '合計特殊出生率',
    unit: '率',
    cycle: 3,
    period: '年',
    description: '1人の女性が生涯に産む子どもの数の推計。少子化を読む基幹指標。'
  },
  {
    id: 'unemployment',
    code: '0301010000020020010',
    name: '完全失業率',
    unit: '%',
    cycle: 3,
    period: '年',
    description: '労働力人口に占める完全失業者の割合。景気と雇用の状態を示す。'
  },
  {
    id: 'job-openings',
    code: '0301020001000010010',
    name: '有効求人倍率',
    unit: '倍',
    cycle: 3,
    period: '年',
    description: 'ハローワークの求人数を求職者数で割った指標。1倍を超えると求人超過。'
  },
  {
    id: 'minimum-wage',
    code: '0302140000000010010',
    name: '地域別最低賃金',
    unit: '円',
    cycle: 4,
    period: '年度',
    description: '都道府県ごとに定められた地域別最低賃金の額（時給）。'
  },
  {
    id: 'childcare-waitlist',
    code: '1503060701000010010',
    name: '保育所等利用待機児童数',
    unit: '人',
    cycle: 3,
    period: '年',
    description: '保育所等の利用を希望しながら入所できない待機児童数。'
  },
  {
    id: 'births',
    code: '0203010000000010000',
    name: '出生数',
    unit: '人',
    cycle: 3,
    period: '年',
    description: '1年間の出生数（日本国内）。'
  },
  {
    id: 'deaths',
    code: '0203020000000010000',
    name: '死亡数',
    unit: '人',
    cycle: 3,
    period: '年',
    description: '1年間の死亡数（日本国内）。'
  },
  {
    id: 'households',
    code: '0202000000000010000',
    name: '世帯数',
    unit: '世帯',
    cycle: 3,
    period: '年',
    description: '世帯の総数。単身世帯の増加などを読む指標。'
  },
  {
    id: 'foreigners',
    code: '0201100001000010000',
    name: '外国人人口',
    unit: '人',
    cycle: 3,
    period: '年',
    description: '日本に常住する外国人人口（国勢調査）。'
  }
];

function parseTime(time) {
  if (typeof time !== 'string') {
    return null;
  }
  var match = /^(\d{4})(CY|FY)00$/.exec(time);
  return match ? match[1] : null;
}

function toNumber(value) {
  if (value === null || value === undefined || value === '') {
    return null;
  }
  var num = Number(String(value).replace(/,/g, ''));
  return isFinite(num) ? num : null;
}

function extractValues(json) {
  var dataInf = json && json.GET_STATS && json.GET_STATS.STATISTICAL_DATA &&
    json.GET_STATS.STATISTICAL_DATA.DATA_INF;
  if (!dataInf || !dataInf.DATA_OBJ) {
    return [];
  }
  var rows = Array.isArray(dataInf.DATA_OBJ) ? dataInf.DATA_OBJ : [dataInf.DATA_OBJ];
  return rows
    .map(function(row) {
      return row && row.VALUE ? row.VALUE : null;
    })
    .filter(Boolean);
}

function normalizeIndicator(def, json) {
  var values = extractValues(json);
  var nationalByYear = {};
  var prefectureByYear = {};

  values.forEach(function(value) {
    var year = parseTime(value['@time']);
    var num = toNumber(value['$']);
    if (!year || num === null) {
      return;
    }
    var regionCode = value['@regionCode'];
    if (regionCode === NATIONAL_CODE) {
      nationalByYear[year] = num;
      return;
    }
    if (PREFECTURE_NAME_BY_CODE[regionCode]) {
      if (!prefectureByYear[year]) {
        prefectureByYear[year] = {};
      }
      prefectureByYear[year][regionCode] = num;
    }
  });

  var nationalYears = Object.keys(nationalByYear).sort();
  if (nationalYears.length > MAX_NATIONAL_YEARS) {
    nationalYears = nationalYears.slice(nationalYears.length - MAX_NATIONAL_YEARS);
  }

  var prefectureYears = Object.keys(prefectureByYear).sort();
  var latestPrefectureYear = prefectureYears[prefectureYears.length - 1];
  var prefectures = null;
  if (latestPrefectureYear) {
    var latest = prefectureByYear[latestPrefectureYear];
    var labels = [];
    var data = [];
    PREFECTURES.forEach(function(pref) {
      if (latest[pref.code] !== undefined) {
        labels.push(pref.name);
        data.push(latest[pref.code]);
      }
    });
    if (labels.length > 0) {
      prefectures = {
        year: latestPrefectureYear,
        labels: labels,
        data: data
      };
    }
  }

  return {
    id: def.id,
    code: def.code,
    name: def.name,
    unit: def.unit,
    period: def.period,
    description: def.description,
    national: {
      labels: nationalYears,
      data: nationalYears.map(function(year) {
        return nationalByYear[year];
      })
    },
    prefectures: prefectures
  };
}

function fetchIndicator(def) {
  var regionCodes = [NATIONAL_CODE]
    .concat(PREFECTURES.map(function(pref) { return pref.code; }))
    .join(',');
  var params = new URLSearchParams({
    Lang: 'JP',
    IndicatorCode: def.code,
    Cycle: String(def.cycle),
    IsSeasonalAdjustment: '1',
    RegionCode: regionCodes
  });
  var url = DASHBOARD_ENDPOINT + '?' + params.toString();
  var controller = new AbortController();
  var timer = setTimeout(function() { controller.abort(); }, REQUEST_TIMEOUT_MS);

  return fetch(url, {
    signal: controller.signal,
    headers: {
      'User-Agent': 'graph-tutorial-collector/0.5 (+https://github.com/watanabe3tipapa/graph-tutorial)'
    }
  })
    .then(function(response) {
      if (!response.ok) {
        throw new Error(def.name + ': 統計ダッシュボード API HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function(json) {
      var status = json && json.GET_STATS && json.GET_STATS.RESULT &&
        json.GET_STATS.RESULT.status;
      if (status && status !== '0') {
        var message = json.GET_STATS.RESULT.errorMsg || '不明なエラー';
        throw new Error(def.name + ': 統計ダッシュボード API エラー（' + status + '）' + message);
      }
      return normalizeIndicator(def, json);
    })
    .finally(function() {
      clearTimeout(timer);
    });
}

function collect() {
  return Promise.all(INDICATORS.map(fetchIndicator)).then(function(indicators) {
    return {
      source: '政府統計の総合窓口（e-Stat）統計ダッシュボード',
      sourceUrl: 'https://dashboard.e-stat.go.jp/',
      credit:
        'このサービスは、統計ダッシュボードのAPI機能を使用していますが、' +
        'サービスの内容は国によって保証されたものではありません。',
      isLive: true,
      indicators: indicators
    };
  });
}

function validate(data) {
  if (!data || !Array.isArray(data.indicators) || data.indicators.length === 0) {
    throw new Error('indicators が空です');
  }
  var seen = {};
  data.indicators.forEach(function(indicator) {
    if (!indicator.id || !indicator.name || !indicator.unit) {
      throw new Error('指標の id/name/unit が不足しています');
    }
    if (seen[indicator.id]) {
      throw new Error('指標 id が重複しています: ' + indicator.id);
    }
    seen[indicator.id] = true;

    var national = indicator.national;
    if (!national || !Array.isArray(national.labels) || !Array.isArray(national.data)) {
      throw new Error(indicator.id + ': national が不足しています');
    }
    if (national.labels.length === 0 || national.labels.length !== national.data.length) {
      throw new Error(indicator.id + ': national の labels/data が不正です');
    }
    national.labels.forEach(function(label, i) {
      if (!/^\d{4}$/.test(label)) {
        throw new Error(indicator.id + ': 年ラベルが4桁ではありません: ' + label);
      }
      if (typeof national.data[i] !== 'number' || !isFinite(national.data[i])) {
        throw new Error(indicator.id + '[' + label + ']: 値が数値ではありません');
      }
    });

    if (indicator.prefectures) {
      var pref = indicator.prefectures;
      if (!Array.isArray(pref.labels) || !Array.isArray(pref.data)) {
        throw new Error(indicator.id + ': prefectures の labels/data が不正です');
      }
      if (pref.labels.length !== 47 || pref.data.length !== 47) {
        throw new Error(
          indicator.id + ': 都道府県データが47件ではありません（' + pref.labels.length + '）'
        );
      }
      pref.data.forEach(function(value, i) {
        if (typeof value !== 'number' || !isFinite(value)) {
          throw new Error(indicator.id + ': 都道府県値が数値ではありません: ' + pref.labels[i]);
        }
      });
    }
  });
}

module.exports = {
  id: 'dashboard-indicators',
  name: '主要統計指標（統計ダッシュボード）',
  cron: '0 5 * * *',
  staleAfterMs: 7 * 24 * 60 * 60 * 1000,
  schema: {
    type: 'object',
    required: ['source', 'indicators'],
    additionalProperties: true,
    properties: {
      source: { type: 'string' },
      sourceUrl: { type: 'string' },
      credit: { type: 'string' },
      isLive: { type: 'boolean' },
      indicators: {
        type: 'array',
        minItems: 5,
        items: {
          type: 'object',
          required: ['id', 'name', 'unit', 'national'],
          additionalProperties: true,
          properties: {
            id: { type: 'string' },
            code: { type: 'string' },
            name: { type: 'string' },
            unit: { type: 'string' },
            period: { type: 'string' },
            description: { type: 'string' },
            national: {
              type: 'object',
              required: ['labels', 'data'],
              additionalProperties: true,
              properties: {
                labels: {
                  type: 'array',
                  minItems: 1,
                  items: { type: 'string', pattern: '^\\d{4}$' }
                },
                data: {
                  type: 'array',
                  minItems: 1,
                  items: { type: 'number' }
                }
              }
            }
          }
        }
      }
    }
  },
  collect: collect,
  validate: validate,
  // 契約テスト用に純関数を公開する
  normalizeIndicator: normalizeIndicator,
  parseTime: parseTime
};
