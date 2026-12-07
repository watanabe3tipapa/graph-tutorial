var DASHBOARD_ENDPOINT =
  'https://dashboard.e-stat.go.jp/api/1.0/Json/getIndicatorInfo';
var REQUEST_TIMEOUT_MS = 60000;
var MAX_DESCRIPTION_LENGTH = 240;

var CYCLE_NAMES = {
  '1': '月',
  '2': '四半期',
  '3': '年',
  '4': '年度'
};

var REGION_RANK_NAMES = {
  '1': '国',
  '2': '全国',
  '3': '都道府県',
  '4': '市区町村'
};

function unique(values) {
  var seen = {};
  var result = [];
  values.forEach(function(value) {
    if (!value || seen[value]) {
      return;
    }
    seen[value] = true;
    result.push(value);
  });
  return result;
}

function compactDescription(obj) {
  var details = obj && obj.details && obj.details.detail;
  if (!details) {
    return '';
  }
  var list = Array.isArray(details) ? details : [details];
  var text = list
    .map(function(detail) {
      return detail && detail['$'] ? String(detail['$']) : '';
    })
    .join(' ')
    .replace(/^"+|"+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (text.length > MAX_DESCRIPTION_LENGTH) {
    return text.slice(0, MAX_DESCRIPTION_LENGTH) + '…';
  }
  return text;
}

function normalizeCatalog(json) {
  var classInf =
    json &&
    json.GET_META_INDICATOR_INF &&
    json.GET_META_INDICATOR_INF.METADATA_INF &&
    json.GET_META_INDICATOR_INF.METADATA_INF.CLASS_INF;
  if (!classInf || !classInf.CLASS_OBJ) {
    return [];
  }
  var rows = Array.isArray(classInf.CLASS_OBJ)
    ? classInf.CLASS_OBJ
    : [classInf.CLASS_OBJ];

  return rows
    .map(function(obj) {
      var classes = obj && obj.CLASS ? obj.CLASS : [];
      var variants = classes.map(function(item) {
        return {
          cycle: item && item.cycle ? String(item.cycle['@code'] || '') : '',
          regionRank: item && item.RegionalRank
            ? String(item.RegionalRank['@code'] || '')
            : '',
          unit: item && item['@unit'] ? String(item['@unit']) : '',
          statName: item && item['@statName'] ? String(item['@statName']) : '',
          fromDate: item && item['@fromDate'] ? String(item['@fromDate']) : '',
          toDate: item && item['@toDate'] ? String(item['@toDate']) : ''
        };
      });

      var cycles = unique(
        variants.map(function(variant) {
          return variant.cycle;
        })
      ).sort();
      var regionRanks = unique(
        variants.map(function(variant) {
          return variant.regionRank;
        })
      ).sort();
      var nationalCycles = unique(
        variants
          .filter(function(variant) {
            return variant.regionRank === '1' || variant.regionRank === '2';
          })
          .map(function(variant) {
            return variant.cycle;
          })
      ).sort();
      var prefectureCycles = unique(
        variants
          .filter(function(variant) {
            return variant.regionRank === '3';
          })
          .map(function(variant) {
            return variant.cycle;
          })
      ).sort();
      var units = unique(
        variants.map(function(variant) {
          return variant.unit;
        })
      );
      var statNames = unique(
        variants.map(function(variant) {
          return variant.statName;
        })
      );
      var fromDates = variants
        .map(function(variant) {
          return variant.fromDate;
        })
        .filter(Boolean)
        .sort();
      var toDates = variants
        .map(function(variant) {
          return variant.toDate;
        })
        .filter(Boolean)
        .sort();

      if (!obj || !obj['@code'] || !obj['@name'] || cycles.length === 0) {
        return null;
      }

      return {
        code: String(obj['@code']),
        name: String(obj['@name']),
        shortName: classes[0] && classes[0]['@sname']
          ? String(classes[0]['@sname'])
          : '',
        description: compactDescription(obj),
        units: units,
        statNames: statNames,
        cycles: cycles,
        nationalCycles: nationalCycles,
        prefectureCycles: prefectureCycles,
        regionRanks: regionRanks,
        fromDate: fromDates[0] || '',
        toDate: toDates[toDates.length - 1] || ''
      };
    })
    .filter(Boolean)
    .sort(function(a, b) {
      return a.code < b.code ? -1 : a.code > b.code ? 1 : 0;
    });
}

function collect() {
  var url = DASHBOARD_ENDPOINT + '?Lang=JP&SearchIndicatorWord=';
  var controller = new AbortController();
  var timer = setTimeout(function() {
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  return fetch(url, {
    signal: controller.signal,
    headers: {
      'User-Agent':
        'graph-tutorial-collector/0.6 (+https://github.com/watanabe3tipapa/graph-tutorial)'
    }
  })
    .then(function(response) {
      if (!response.ok) {
        throw new Error('統計ダッシュボード API HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function(json) {
      var status =
        json &&
        json.GET_META_INDICATOR_INF &&
        json.GET_META_INDICATOR_INF.RESULT &&
        json.GET_META_INDICATOR_INF.RESULT.status;
      if (status && status !== '0') {
        var message =
          json.GET_META_INDICATOR_INF.RESULT.errorMsg || '不明なエラー';
        throw new Error(
          '統計ダッシュボード API エラー（' + status + '）' + message
        );
      }
      var indicators = normalizeCatalog(json);
      if (indicators.length === 0) {
        throw new Error('指標メタデータが空です');
      }
      return {
        source: '政府統計の総合窓口（e-Stat）統計ダッシュボード',
        sourceUrl: 'https://dashboard.e-stat.go.jp/',
        credit:
          'このサービスは、統計ダッシュボードのAPI機能を使用していますが、' +
          'サービスの内容は国によって保証されたものではありません。',
        isLive: true,
        indicatorCount: indicators.length,
        indicators: indicators
      };
    })
    .finally(function() {
      clearTimeout(timer);
    });
}

function validate(data) {
  if (
    !data ||
    !Array.isArray(data.indicators) ||
    data.indicators.length < 1000
  ) {
    throw new Error(
      '指標カタログが空、または件数が想定より少なすぎます: ' +
        ((data && data.indicators && data.indicators.length) || 0)
    );
  }
  if (data.indicatorCount !== data.indicators.length) {
    throw new Error('indicatorCount と indicators の件数が一致しません');
  }

  var seen = {};
  data.indicators.forEach(function(indicator) {
    if (!/^\d{19}$/.test(indicator.code)) {
      throw new Error('指標コードが19桁の数字ではありません: ' + indicator.code);
    }
    if (seen[indicator.code]) {
      throw new Error('指標コードが重複しています: ' + indicator.code);
    }
    seen[indicator.code] = true;
    if (!indicator.name || !indicator.name.trim()) {
      throw new Error(indicator.code + ': 指標名が空です');
    }
    if (!Array.isArray(indicator.cycles) || indicator.cycles.length === 0) {
      throw new Error(indicator.code + ': cycles が空です');
    }
    indicator.cycles.forEach(function(cycle) {
      if (!CYCLE_NAMES[cycle]) {
        throw new Error(indicator.code + ': 不明な周期コードです: ' + cycle);
      }
    });
    if (
      !Array.isArray(indicator.regionRanks) ||
      indicator.regionRanks.length === 0
    ) {
      throw new Error(indicator.code + ': regionRanks が空です');
    }
    indicator.regionRanks.forEach(function(rank) {
      if (!REGION_RANK_NAMES[rank]) {
        throw new Error(indicator.code + ': 不明な地域階層です: ' + rank);
      }
    });
    if (!Array.isArray(indicator.units)) {
      throw new Error(indicator.code + ': units が配列ではありません');
    }
    if (!Array.isArray(indicator.statNames)) {
      throw new Error(indicator.code + ': statNames が配列ではありません');
    }
    if (!Array.isArray(indicator.nationalCycles)) {
      throw new Error(indicator.code + ': nationalCycles が配列ではありません');
    }
    if (!Array.isArray(indicator.prefectureCycles)) {
      throw new Error(indicator.code + ': prefectureCycles が配列ではありません');
    }
  });
}

module.exports = {
  id: 'indicator-catalog',
  name: '統計指標カタログ（統計ダッシュボード）',
  cron: '0 4 * * 1',
  staleAfterMs: 30 * 24 * 60 * 60 * 1000,
  schema: {
    type: 'object',
    required: ['source', 'indicatorCount', 'indicators'],
    additionalProperties: true,
    properties: {
      source: { type: 'string' },
      sourceUrl: { type: 'string' },
      credit: { type: 'string' },
      isLive: { type: 'boolean' },
      indicatorCount: { type: 'integer', minimum: 1000 },
      indicators: {
        type: 'array',
        minItems: 1000,
        items: {
          type: 'object',
          required: [
            'code',
            'name',
            'units',
            'statNames',
            'cycles',
            'nationalCycles',
            'prefectureCycles',
            'regionRanks'
          ],
          additionalProperties: true,
          properties: {
            code: { type: 'string', pattern: '^\\d{19}$' },
            name: { type: 'string' },
            shortName: { type: 'string' },
            description: { type: 'string' },
            units: { type: 'array', items: { type: 'string' } },
            statNames: { type: 'array', items: { type: 'string' } },
            cycles: {
              type: 'array',
              minItems: 1,
              items: { type: 'string', enum: ['1', '2', '3', '4'] }
            },
            nationalCycles: {
              type: 'array',
              items: { type: 'string', enum: ['1', '2', '3', '4'] }
            },
            prefectureCycles: {
              type: 'array',
              items: { type: 'string', enum: ['1', '2', '3', '4'] }
            },
            regionRanks: {
              type: 'array',
              minItems: 1,
              items: { type: 'string', enum: ['1', '2', '3', '4'] }
            },
            fromDate: { type: 'string' },
            toDate: { type: 'string' }
          }
        }
      }
    }
  },
  collect: collect,
  validate: validate,
  // 契約テスト用に純関数を公開する
  normalizeCatalog: normalizeCatalog,
  cycleName: function(code) {
    return CYCLE_NAMES[code] || '';
  },
  regionRankName: function(code) {
    return REGION_RANK_NAMES[code] || '';
  }
};
