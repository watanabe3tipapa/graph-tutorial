#!/usr/bin/env node

var fs = require('fs');
var path = require('path');

var DATA_DIR = path.join(__dirname, '..', 'data');
var MAX_FRESHNESS_DAYS = 90;
var failures = [];

function check(condition, message) {
  if (!condition) {
    failures.push(message);
  }
}

function load(id) {
  var p = path.join(DATA_DIR, id + '.json');
  if (!fs.existsSync(p)) {
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch (e) {
    failures.push(id + ': JSON のパースに失敗');
    return null;
  }
}

function freshnessDays(iso) {
  if (!iso) {
    return Infinity;
  }
  var t = new Date(iso).getTime();
  if (isNaN(t)) {
    return Infinity;
  }
  return (Date.now() - t) / (24 * 60 * 60 * 1000);
}

function checkFreshness(id, iso) {
  var days = freshnessDays(iso);
  check(days <= MAX_FRESHNESS_DAYS, id + ': データが古い（' + Math.round(days) + '日 / 上限 ' + MAX_FRESHNESS_DAYS + '日）');
}

function checkPopulation(id, data) {
  check(Array.isArray(data.labels) && data.labels.length > 0, id + ': labels が空');
  check(
    Array.isArray(data.data) && data.data.length === data.labels.length,
    id + ': labels と data の長さが不一致'
  );
  check(typeof data.unit === 'string' && data.unit.trim() !== '', id + ': unit が不足');
  check(typeof data.source === 'string' && data.source.trim() !== '', id + ': source が不足');
  checkFreshness(id, data.collectedAt);

  if (!Array.isArray(data.labels) || !Array.isArray(data.data)) {
    return;
  }
  var seenYear = {};
  data.labels.forEach(function(year, i) {
    check(typeof year === 'string' && /^\d{4}$/.test(year), id + ': ラベルが年（4桁）でない: ' + year);
    check(!seenYear[year], id + ': 年が重複: ' + year);
    seenYear[year] = true;
    var v = data.data[i];
    check(typeof v === 'number' && isFinite(v), id + '[' + year + ']: 値が数値でない');
    check(typeof v === 'number' && v >= 10000000 && v <= 500000000, id + '[' + year + ']: 値が想定範囲外: ' + v);
  });
}

console.log('smoke-test: 保存済みデータの整合性を検証します');

// ---- ebpm-repos ----
var repos = load('ebpm-repos');
check(repos !== null, 'ebpm-repos: データファイルが存在しない');
if (repos) {
  check(Array.isArray(repos.repos) && repos.repos.length > 0, 'ebpm-repos: repos が空');
  check(
    Array.isArray(repos.categories) && repos.categories.length >= 5 && repos.categories.length <= 20,
    'ebpm-repos: カテゴリ数が想定範囲外（5〜20）: ' + (repos.categories || []).length
  );
  check(
    repos.repos.length >= 20 && repos.repos.length <= 200,
    'ebpm-repos: 件数が想定範囲外（20〜200）: ' + repos.repos.length
  );
  checkFreshness('ebpm-repos', repos.collectedAt);

  if (Array.isArray(repos.repos)) {
    var seenKeys = {};
    var seenCategories = {};
    repos.repos.forEach(function(r, i) {
      var idx = 'ebpm-repos[' + i + ']';
      check(r && r.owner && r.name, idx + ': owner/name が不足');
      check(r && r.category, idx + ': category が不足');
      if (r) {
        check(
          /^[A-Za-z0-9_.-]+$/.test(r.owner) && /^[A-Za-z0-9_.-]+$/.test(r.name),
          idx + ': owner/name に不正な文字: ' + (r.owner || '') + '/' + (r.name || '')
        );
        var key = r.owner + '/' + r.name;
        check(!seenKeys[key], idx + ': リポジトリが重複: ' + key);
        seenKeys[key] = true;
        check(
          r.stars === null || (typeof r.stars === 'number' && r.stars >= 0 && r.stars <= 1000000),
          idx + ': stars が想定範囲外: ' + r.stars
        );
        seenCategories[r.category] = true;
      }
    });
    check(
      Object.keys(seenCategories).length === repos.categories.length,
      'ebpm-repos: categories 一覧と repos 内の category が不一致'
    );
  }
  check(
    Array.isArray(repos.categories) && new Set(repos.categories).size === repos.categories.length,
    'ebpm-repos: categories に重複がある'
  );
}

// ---- population / estat-population ----
var population = load('population');
check(population !== null, 'population: データファイルが存在しない');
if (population) {
  checkPopulation('population', population);
}

var estat = load('estat-population');
if (estat) {
  checkPopulation('estat-population', estat);
}

// ---- dashboard-indicators ----
var indicators = load('dashboard-indicators');
check(indicators !== null, 'dashboard-indicators: データファイルが存在しない');
if (indicators) {
  check(
    Array.isArray(indicators.indicators) && indicators.indicators.length >= 8,
    'dashboard-indicators: 指標数が想定範囲外（8以上）: ' +
      (indicators.indicators || []).length
  );
  checkFreshness('dashboard-indicators', indicators.collectedAt);

  var seenIndicatorIds = {};
  (indicators.indicators || []).forEach(function(indicator, i) {
    var idx = 'dashboard-indicators[' + i + ']';
    check(indicator && indicator.id, idx + ': id が不足');
    check(indicator && indicator.name, idx + ': name が不足');
    check(indicator && typeof indicator.unit === 'string' && indicator.unit.trim() !== '', idx + ': unit が不足');
    if (indicator && indicator.id) {
      check(!seenIndicatorIds[indicator.id], idx + ': 指標 id が重複: ' + indicator.id);
      seenIndicatorIds[indicator.id] = true;
    }

    var national = indicator && indicator.national;
    if (!national) {
      check(false, idx + ': national が不足');
      return;
    }
    check(
      Array.isArray(national.labels) && national.labels.length > 0,
      idx + ': national.labels が空'
    );
    check(
      Array.isArray(national.data) && national.data.length === national.labels.length,
      idx + ': national の labels と data の長さが不一致'
    );
    if (Array.isArray(national.labels) && Array.isArray(national.data)) {
      var previousYear = null;
      national.labels.forEach(function(year, j) {
        check(/^\d{4}$/.test(year), idx + ': 年ラベルが4桁でない: ' + year);
        if (previousYear !== null) {
          check(Number(year) > Number(previousYear), idx + ': 年が昇順でない: ' + previousYear + ' -> ' + year);
        }
        previousYear = year;
        var value = national.data[j];
        check(typeof value === 'number' && isFinite(value), idx + '[' + year + ']: 値が数値でない');
      });
    }

    var pref = indicator.prefectures;
    if (pref) {
      check(pref.year && /^\d{4}$/.test(pref.year), idx + ': 都道府県データの年が不正: ' + pref.year);
      check(
        Array.isArray(pref.labels) && pref.labels.length === 47,
        idx + ': 都道府県ラベルが47件でない: ' + (pref.labels || []).length
      );
      check(
        Array.isArray(pref.data) && pref.data.length === 47,
        idx + ': 都道府県データが47件でない: ' + (pref.data || []).length
      );
      if (Array.isArray(pref.data)) {
        pref.data.forEach(function(value, j) {
          check(typeof value === 'number' && isFinite(value), idx + ': 都道府県値が数値でない: ' + (pref.labels || [])[j]);
        });
      }
    }
  });
}

// ---- indicator-catalog ----
var catalog = load('indicator-catalog');
check(catalog !== null, 'indicator-catalog: データファイルが存在しない');
if (catalog) {
  check(
    Array.isArray(catalog.indicators) && catalog.indicators.length >= 1000,
    'indicator-catalog: 指標数が想定より少ない: ' + (catalog.indicators || []).length
  );
  check(
    catalog.indicatorCount === (catalog.indicators || []).length,
    'indicator-catalog: indicatorCount と indicators の件数が不一致'
  );
  checkFreshness('indicator-catalog', catalog.collectedAt);

  var seenCatalogCodes = {};
  var annual = 0;
  var prefecture = 0;
  (catalog.indicators || []).forEach(function(indicator, i) {
    var idx = 'indicator-catalog[' + i + ']';
    check(/^\d{19}$/.test(indicator.code), idx + ': 指標コードが19桁でない: ' + indicator.code);
    check(!seenCatalogCodes[indicator.code], idx + ': 指標コードが重複: ' + indicator.code);
    seenCatalogCodes[indicator.code] = true;
    check(typeof indicator.name === 'string' && indicator.name.trim() !== '', idx + ': name が空');
    check(Array.isArray(indicator.cycles) && indicator.cycles.length > 0, idx + ': cycles が空');
    check(
      Array.isArray(indicator.regionRanks) && indicator.regionRanks.length > 0,
      idx + ': regionRanks が空'
    );
    check(Array.isArray(indicator.units), idx + ': units が配列でない');
    check(
      Array.isArray(indicator.nationalCycles),
      idx + ': nationalCycles が配列でない'
    );
    check(
      Array.isArray(indicator.prefectureCycles),
      idx + ': prefectureCycles が配列でない'
    );
    if (Array.isArray(indicator.cycles) && indicator.cycles.indexOf('3') !== -1) {
      annual += 1;
    }
    if (Array.isArray(indicator.regionRanks) && indicator.regionRanks.indexOf('3') !== -1) {
      prefecture += 1;
    }
  });
  check(annual >= 1000, 'indicator-catalog: 年次系列が少なすぎる: ' + annual);
  check(prefecture >= 1000, 'indicator-catalog: 都道府県系列が少なすぎる: ' + prefecture);
}

// ---- kitesurf-snapshot（任意: CF_ACCOUNT_ID / CF_TOKEN 設定時のみ生成される） ----
var kitesurf = load('kitesurf-snapshot');
if (kitesurf) {
  check(
    typeof kitesurf.readmeMarkdown === 'string' && kitesurf.readmeMarkdown.trim().length >= 100,
    'kitesurf-snapshot: readmeMarkdown が空または短すぎる'
  );
  checkFreshness('kitesurf-snapshot', kitesurf.collectedAt);
}

if (failures.length > 0) {
  console.error('smoke-test FAILED:');
  failures.forEach(function(f) {
    console.error('  - ' + f);
  });
  process.exit(1);
}

console.log('smoke-test OK');