var test = require('node:test');
var assert = require('node:assert/strict');

var collector = require('../collectors/dashboard-indicators/collector');

function makeValues() {
  var values = [
    { VALUE: { '@regionCode': '00000', '@regionRank': '2', '@time': '2024CY00', '$': '100' } },
    { VALUE: { '@regionCode': '00000', '@regionRank': '2', '@time': '2025CY00', '$': '90' } },
    { VALUE: { '@regionCode': '00000', '@regionRank': '2', '@time': '20260100', '$': '80' } },
    { VALUE: { '@regionCode': '00000', '@regionRank': '2', '@time': '2025CY00', '$': '…' } }
  ];
  for (var i = 1; i <= 47; i++) {
    var code = String(i * 1000).padStart(5, '0');
    values.push({
      VALUE: {
        '@regionCode': code,
        '@regionRank': '3',
        '@time': '2024CY00',
        '$': String(1000 + i)
      }
    });
    values.push({
      VALUE: {
        '@regionCode': code,
        '@regionRank': '3',
        '@time': '2025CY00',
        '$': String(2000 + i)
      }
    });
  }
  return values;
}

test('parseTime: 年・年度のみを4桁年に正規化し、月次は除外する', function() {
  assert.equal(collector.parseTime('2025CY00'), '2025');
  assert.equal(collector.parseTime('2024FY00'), '2024');
  assert.equal(collector.parseTime('20260100'), null);
  assert.equal(collector.parseTime('invalid'), null);
  assert.equal(collector.parseTime(undefined), null);
});

test('normalizeIndicator: 全国の時系列と最新年の都道府県系列を構築する', function() {
  var def = {
    id: 'population',
    code: '0201010000000010000',
    name: '総人口',
    unit: '人',
    cycle: 3,
    period: '年',
    description: 'テスト用'
  };
  var json = {
    GET_STATS: {
      STATISTICAL_DATA: {
        DATA_INF: { DATA_OBJ: makeValues() }
      }
    }
  };

  var result = collector.normalizeIndicator(def, json);

  assert.equal(result.id, 'population');
  assert.deepEqual(result.national.labels, ['2024', '2025']);
  assert.deepEqual(result.national.data, [100, 90]);
  assert.equal(result.prefectures.year, '2025');
  assert.equal(result.prefectures.labels.length, 47);
  assert.equal(result.prefectures.labels[0], '北海道');
  assert.equal(result.prefectures.data[0], 2001);
  assert.equal(result.prefectures.labels[46], '沖縄県');
  assert.equal(result.prefectures.data[46], 2047);
});

test('normalizeIndicator: 都道府県データが無い指標は prefectures を null にする', function() {
  var def = {
    id: 'unemployment',
    code: 'x',
    name: '完全失業率',
    unit: '%',
    cycle: 3,
    period: '年',
    description: 'テスト用'
  };
  var json = {
    GET_STATS: {
      STATISTICAL_DATA: {
        DATA_INF: {
          DATA_OBJ: [
            { VALUE: { '@regionCode': '00000', '@regionRank': '2', '@time': '2025CY00', '$': '2.5' } }
          ]
        }
      }
    }
  };

  var result = collector.normalizeIndicator(def, json);
  assert.deepEqual(result.national.labels, ['2025']);
  assert.equal(result.prefectures, null);
});

test('validate: 47都道府県が揃っていないデータは拒否する', function() {
  var valid = {
    indicators: [
      {
        id: 'population',
        name: '総人口',
        unit: '人',
        national: { labels: ['2025'], data: [100] },
        prefectures: {
          year: '2025',
          labels: ['北海道'],
          data: [1]
        }
      }
    ]
  };
  assert.throws(function() {
    collector.validate(valid);
  }, /47件ではありません/);
});

test('validate: 正しい構造のデータは通過する', function() {
  var labels = [];
  var data = [];
  for (var i = 0; i < 47; i++) {
    labels.push('都道府県' + i);
    data.push(i);
  }
  var valid = {
    indicators: [
      {
        id: 'population',
        name: '総人口',
        unit: '人',
        national: { labels: ['2025'], data: [100] },
        prefectures: { year: '2025', labels: labels, data: data }
      }
    ]
  };
  assert.doesNotThrow(function() {
    collector.validate(valid);
  });
});
