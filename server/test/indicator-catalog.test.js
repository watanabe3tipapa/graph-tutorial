var test = require('node:test');
var assert = require('node:assert/strict');

var collector = require('../collectors/indicator-catalog/collector');

function meta(code, name, classes) {
  return {
    '@code': code,
    '@name': name,
    details: { detail: [{ '$': '"テスト用の説明"' }] },
    CLASS: classes
  };
}

function classItem(cycle, rank, unit, statName) {
  return {
    cycle: { '@code': cycle, '@name': 'テスト周期' },
    RegionalRank: { '@code': rank, '@name': 'テスト地域' },
    IsSeasonal: { '@code': '1' },
    '@unit': unit,
    '@statName': statName,
    '@fromDate': '2000CY00',
    '@toDate': '9999CY00'
  };
}

test('normalizeCatalog: 指標ごとに周期・地域・単位・統計名を集約する', function() {
  var json = {
    GET_META_INDICATOR_INF: {
      METADATA_INF: {
        CLASS_INF: {
          CLASS_OBJ: [
            meta('0201010000000010000', '総人口', [
              classItem('3', '2', '人', '人口推計'),
              classItem('3', '3', '人', '人口推計'),
              classItem('1', '2', '人', '人口推計')
            ]),
            meta('0301010000020020010', '完全失業率', [
              classItem('3', '2', '%', '労働力調査')
            ])
          ]
        }
      }
    }
  };

  var indicators = collector.normalizeCatalog(json);
  assert.equal(indicators.length, 2);
  assert.equal(indicators[0].code, '0201010000000010000');
  assert.equal(indicators[0].name, '総人口');
  assert.deepEqual(indicators[0].cycles, ['1', '3']);
  assert.deepEqual(indicators[0].nationalCycles, ['1', '3']);
  assert.deepEqual(indicators[0].prefectureCycles, ['3']);
  assert.deepEqual(indicators[0].regionRanks, ['2', '3']);
  assert.deepEqual(indicators[0].units, ['人']);
  assert.deepEqual(indicators[0].statNames, ['人口推計']);
  assert.equal(indicators[0].description, 'テスト用の説明');
});

test('normalizeCatalog: CLASS_OBJ が単一オブジェクトでも配列として扱う', function() {
  var json = {
    GET_META_INDICATOR_INF: {
      METADATA_INF: {
        CLASS_INF: {
          CLASS_OBJ: meta('0201010000000010000', '総人口', [
            classItem('3', '2', '人', '人口推計')
          ])
        }
      }
    }
  };
  var indicators = collector.normalizeCatalog(json);
  assert.equal(indicators.length, 1);
  assert.equal(indicators[0].name, '総人口');
});

test('normalizeCatalog: メタデータが無ければ空配列を返す', function() {
  assert.deepEqual(collector.normalizeCatalog({}), []);
});

test('validate: 指標数が少なすぎるカタログは拒否する', function() {
  assert.throws(function() {
    collector.validate({ indicatorCount: 1, indicators: [] });
  }, /件数/);
});

test('validate: 十分な件数と正しい構造なら通過する', function() {
  var indicators = [];
  for (var i = 0; i < 1000; i++) {
    indicators.push({
      code: String(i).padStart(19, '0'),
      name: '指標' + i,
      units: ['人'],
      statNames: ['テスト統計'],
      cycles: ['3'],
      nationalCycles: ['3'],
      prefectureCycles: [],
      regionRanks: ['2']
    });
  }
  assert.doesNotThrow(function() {
    collector.validate({ indicatorCount: indicators.length, indicators: indicators });
  });
});

test('validate: 19桁でない指標コードは拒否する', function() {
  var indicators = [];
  for (var i = 0; i < 1000; i++) {
    indicators.push({
      code: i === 0 ? '123' : String(i).padStart(19, '0'),
      name: '指標' + i,
      units: ['人'],
      statNames: ['テスト統計'],
      cycles: ['3'],
      nationalCycles: ['3'],
      prefectureCycles: [],
      regionRanks: ['2']
    });
  }
  assert.throws(function() {
    collector.validate({ indicatorCount: indicators.length, indicators: indicators });
  }, /19桁/);
});
