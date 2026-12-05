/* ============================================================================
 * KbizLab 기업 통합진단 · 재무제표 3개년 추출 (finstatement.js)
 *  - 재무제표(XLSX·CSV·PDF)에서 최근 3개년 매출·영업이익·당기순이익·자산·부채·자본을 읽는다.
 *  - 원칙: 확실히 읽은 값만 채운다. 열 순서를 확인할 수 없으면 경고를 남긴다.
 *  - 표 인식의 핵심부는 순수 함수(parseText / parseRows) → node 테스트 대상.
 * ========================================================================== */
(function (root) {
  'use strict';

  var LABELS = [
    { key: 'revenue', label: '매출액', names: ['매출액', '영업수익', '수익(매출액)', '매출수익', '매출'] },
    { key: 'opIncome', label: '영업이익', names: ['영업이익', '영업손익'] },
    { key: 'netIncome', label: '당기순이익', names: ['당기순이익', '당기순손익', '분기순이익', '당기순이익(손실)', '순이익'] },
    { key: 'assets', label: '자산총계', names: ['자산총계', '자산합계', '자산 총계'] },
    { key: 'liabilities', label: '부채총계', names: ['부채총계', '부채합계', '부채 총계'] },
    { key: 'equity', label: '자본총계', names: ['자본총계', '자본합계', '자본 총계'] },
    { key: 'capital', label: '자본금', names: ['자본금'] },
    { key: 'rndCost', label: '연구개발비', names: ['연구개발비', '경상개발비', '연구비'] },
    { key: 'land', label: '토지', names: ['토지'] },
    { key: 'building', label: '건물', names: ['건물', '건축물'] }
  ];

  var UNITS = [['억원', 1e8], ['억', 1e8], ['천만원', 1e7], ['백만원', 1e6], ['백만', 1e6], ['만원', 1e4], ['천원', 1e3], ['원', 1]];

  function norm(s) {
    return String(s === null || s === undefined ? '' : s)
      .replace(/\u00a0/g, ' ')
      .replace(/[\u2000-\u200b\u3000]/g, ' ')
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/\r/g, '');
  }
  function despace(s) { return norm(s).replace(/\s+/g, ''); }
  function numOf(t) {
    if (t === null || t === undefined) return null;
    var s = String(t).trim();
    if (!s) return null;
    var neg = /^\(.*\)$/.test(s) || /^-/.test(s);
    s = s.replace(/[(),\s원]/g, '').replace(/[^0-9.]/g, '');
    if (!s) return null;
    var n = Number(s);
    if (!isFinite(n)) return null;
    return neg ? -n : n;
  }

  function detectUnit(text) {
    var m = despace(text).match(/단위[:：]?(억원|억|천만원|백만원|백만|만원|천원|원)/);
    if (!m) return { unit: null, mult: 1 };
    var mult = 1;
    for (var i = 0; i < UNITS.length; i++) if (UNITS[i][0] === m[1]) mult = UNITS[i][1];
    return { unit: m[1], mult: mult };
  }

  /* 머리글에서 열 순서를 읽는다: 당기 / 전기 / 전전기, 또는 연도 3개 */
  function columnOrder(headerCells) {
    var cells = headerCells.map(function (c) { return despace(c); });
    var idx = { cur: -1, prev: -1, prev2: -1 };
    cells.forEach(function (c, i) {
      if (/당기|당해|제\d+기|금기/.test(c) && !/전기|전전기/.test(c) && idx.cur < 0) idx.cur = i;
      if (/^전기$|전기\(/.test(c) && idx.prev < 0) idx.prev = i;
      if (/전전기/.test(c) && idx.prev2 < 0) idx.prev2 = i;
      if (/전기/.test(c) && !/전전기/.test(c) && idx.prev < 0) idx.prev = i;
    });
    if (idx.cur >= 0 && idx.prev >= 0 && idx.prev2 >= 0) return [idx.cur, idx.prev, idx.prev2];
    var years = [];
    cells.forEach(function (c, i) {
      var m = c.match(/(20\d{2})/);
      if (m) years.push({ i: i, y: Number(m[1]) });
    });
    if (years.length >= 3) {
      years.sort(function (a, b) { return b.y - a.y; });
      return [years[0].i, years[1].i, years[2].i];
    }
    return null;
  }

  function matchLabel(cell) {    var c = despace(cell);
    if (!c) return null;
    for (var i = 0; i < LABELS.length; i++) {
      var L = LABELS[i];
      for (var j = 0; j < L.names.length; j++) {
        var n = despace(L.names[j]);
        if (c === n || c.indexOf(n) === 0) {
          // '매출원가'·'매출채권' 같은 다른 계정과목을 매출액으로 오인하지 않는다
          var rest = c.slice(n.length);
          if (rest && /^(원가|채권|채무|외상|증가|감소)/.test(rest)) continue;
          return L;
        }
      }
    }
    return null;
  }

  function emptyFields() {
    var o = {};
    LABELS.forEach(function (L) { o[L.key] = [null, null, null]; });
    return o;
  }

  /* ── 텍스트 표 ─────────────────────────────────────────────── */
  function parseText(text0) {
    var text = norm(text0);
    var u = detectUnit(text);
    var lines = text.split('\n');
    var order = null, years = null, headerFound = false;
    var fields = emptyFields();
    var warnings = [], found = {};

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var compact = despace(line);
      if (!compact) continue;
      if (!order) {
        var cellGuess = line.split(/\s{2,}|\t|\|/).filter(function (x) { return x.trim(); });
        var hc = cellGuess.length >= 3 ? cellGuess : line.split(/\s+/);
        var o = columnOrder(hc);
        if (o) {
          // 머리글에 '과목' 같은 라벨 칸이 있으면 숫자 배열에는 그 칸이 없다 → 한 칸 당긴다
          var firstIsPeriod = /당기|전기|전전기|20\d{2}/.test(despace(hc[0] || ''));
          order = o.map(function (x) { return firstIsPeriod ? x : Math.max(0, x - 1); });
          years = hc; headerFound = true;
        }
      }
      var L = matchLabel(line.split(/\s{2,}|\t|\|/)[0] || line);
      if (!L) {
        // '매출액 12,800 11,200 10,100' 처럼 공백 한 칸으로 붙은 경우
        var m0 = compact.match(/^([가-힣()\s]+)/);
        if (m0) L = matchLabel(m0[1]);
      }
      if (!L || found[L.key]) continue;
      var nums = [];
      // 공백으로 나뉜 숫자 토큰만 쓴다(‘12,800 11,200’을 한 숫자로 붙이지 않기 위해)
      line.split(/[\s|]+/).forEach(function (tk) {
        var m = String(tk).match(/^\(?-?\d[\d,]*(?:\.\d+)?\)?원?$/);
        if (m) { var v0 = numOf(m[0].replace(/원$/, '')); if (v0 !== null) nums.push(v0); }
      });
      if (!nums.length) {
        var re = /\(?-?\d[\d,]*(?:\.\d+)?\)?/g, mm;
        while ((mm = re.exec(compact)) !== null) nums.push(numOf(mm[0]));
        nums = nums.filter(function (n) { return n !== null; });
        // 라벨 자체에 붙은 숫자(예: '4.당기순이익')는 제외
        if (nums.length && /^\d+\./.test(compact)) nums = nums.slice(1);
      }
      if (!nums.length) {
        var nxt = despace(lines[i + 1] || '');
        if (nxt) {
          var m1 = nxt.match(/^\(?-?\d[\d,]*(?:\.\d+)?\)?/);
          if (m1) nums = [numOf(m1[0])];
        }
      }
      if (!nums.length) continue;
      var picked = [null, null, null];
      if (order) {
        for (var k = 0; k < 3; k++) {
          var v = nums[order[k]];
          picked[k] = v === undefined ? null : v;
        }
      } else {
        for (var k2 = 0; k2 < Math.min(3, nums.length); k2++) picked[k2] = nums[k2];
      }
      fields[L.key] = picked.map(function (v) { return v === null ? null : Math.round(v * u.mult); });
      found[L.key] = true;
    }

    var count = Object.keys(found).length;
    if (!count) warnings.push('재무제표에서 계정과목을 찾지 못했습니다(스캔 이미지 PDF일 수 있습니다). 엑셀·CSV 또는 직접 입력을 이용해 주세요.');
    if (count && !headerFound) warnings.push('열 순서(당기·전기·전전기)를 표 머리글에서 확인하지 못해, 숫자가 나온 순서를 그대로 썼습니다. 표에서 확인해 주세요.');
    if (u.unit === null) warnings.push('금액 단위 표기를 찾지 못했습니다. 원(KRW)으로 읽었으니 표에서 확인해 주세요.');

    return {
      ok: count > 0, unit: u.unit, mult: u.mult, headerFound: headerFound,
      fields: fields, warnings: warnings,
      yearLabels: yearLabelsFromHeader(years)
    };
  }

  function yearLabelsFromHeader(cells) {
    if (!cells) return ['당기', '전기', '전전기'];
    var d = cells.map(function (c) { return despace(c); });
    function find(re) {
      for (var i = 0; i < d.length; i++) if (re.test(d[i])) return d[i];
      return null;
    }
    var cur = find(/당기|당해|제\d+기|금기/);
    var prev = find(/^전기$|전기\(/);
    var prev2 = find(/전전기/);
    if (cur && prev && prev2) return [cur, prev, prev2];
    var ys = [];
    d.forEach(function (c) { var m = c.match(/(20\d{2})/); if (m) ys.push(m[1]); });
    if (ys.length >= 3) {
      ys.sort(function (a, b) { return Number(b) - Number(a); });
      return [ys[0], ys[1], ys[2]];
    }
    return ['당기', '전기', '전전기'];
  }

  /* ── XLSX/CSV 행 배열 ──────────────────────────────────────── */
  function parseRows(rows) {
    var fields = emptyFields();
    var warnings = [], found = {}, order = null, headerCells = null;
    var txt = rows.slice(0, 12).map(function (r) { return r.join(' '); }).join('\n');
    var u = detectUnit(txt);
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r] || [];
      var cells = row.map(function (c) {
        if (c === null || c === undefined) return '';
        if (typeof c === 'number') return String(c);
        return String(c);
      });
      if (!order) {
        var o = columnOrder(cells);
        if (o) {
          var firstIsPeriod = /당기|전기|전전기|20\d{2}/.test(despace(cells[0] || ''));
          order = o.map(function (x) { return firstIsPeriod ? x : Math.max(0, x - 1); });
          headerCells = cells; continue;
        }
      }
      var L = matchLabel(cells[0]);
      if (!L) {
        for (var c0 = 1; c0 < Math.min(3, cells.length); c0++) {
          var L2 = matchLabel(cells[c0]);
          if (L2) { L = L2; break; }
        }
      }
      if (!L || found[L.key]) continue;
      var nums = [];
      cells.forEach(function (c) {
        if (typeof c === 'number') { nums.push(c); return; }
        var s = String(c).trim();
        if (/^\(?-?\d[\d,]*(?:\.\d+)?\)?$/.test(s)) nums.push(numOf(s));
      });
      if (!nums.length) continue;
      var picked = [null, null, null];
      if (order) {
        for (var k = 0; k < 3; k++) picked[k] = nums[order[k]] === undefined ? null : nums[order[k]];
      } else {
        for (var k2 = 0; k2 < Math.min(3, nums.length); k2++) picked[k2] = nums[k2];
      }
      fields[L.key] = picked.map(function (v) { return v === null ? null : Math.round(v * u.mult); });
      found[L.key] = true;
    }
    var count = Object.keys(found).length;
    if (!count) warnings.push('엑셀에서 표준 계정과목을 찾지 못했습니다. 「직접 입력」으로 채워 주세요.');
    if (count && !order) warnings.push('열 순서(당기·전기·전전기)를 확인하지 못했습니다. 표에서 확인해 주세요.');
    if (count && !u.unit) warnings.push('단위 표기를 찾지 못했습니다. 원(KRW)으로 읽었습니다.');
    return {
      ok: count > 0, unit: u.unit, mult: u.mult, headerFound: !!order,
      fields: fields, warnings: warnings,
      yearLabels: yearLabelsFromHeader(headerCells)
    };
  }

  /* 부동산 장부가 = 토지 + 건물 (둘 다 있을 때만 합산) */
  function realEstateBook(fields) {
    if (!fields) return null;
    var land = fields.land && fields.land[0], bld = fields.building && fields.building[0];
    if (land === null || land === undefined) return bld === undefined ? null : bld;
    if (bld === null || bld === undefined) return land;
    return land + bld;
  }

  root.KB_FINSTMT = {
    parseText: parseText, parseRows: parseRows, realEstateBook: realEstateBook,
    detectUnit: detectUnit, columnOrder: columnOrder, LABELS: LABELS
  };
})(typeof window !== 'undefined' ? window : globalThis);
