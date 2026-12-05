/* ============================================================================
 * KbizLab 기업 통합진단 · cretop-pdf.js — 크레탑 PDF/스캔 기업정보 추출 (로컬 벤더링본)
 *
 *   원본: work/cretop360/js/cretop.js (KBCretop, 2026-12-04a)
 *     — 크레탑360 · KbizLab SUITE · 지원레이더가 같은 코드로 PDF를 읽는 공용 파서.
 *   이 파일에서 바꾼 것 (그 밖의 계산식·라벨·정규식은 원본과 동일):
 *     ① pdf.js·Tesseract.js를 CDN이 아니라 이 사이트 안(`js/vendor/...`)에서만 불러온다.
 *        (기업 통합진단은 "파일은 브라우저 밖으로 나가지 않습니다"를 표방하므로 외부 호출 금지)
 *     ② readPdfText(file, maxPages, onPage) — 쪽을 읽을 때마다 콜백(쪽번호·쪽텍스트·글자수).
 *        화면에서 '페이지 n/N' 진행률과 '읽는 대로 반영'을 그리기 위한 것.
 *   ※ 원본을 고칠 일이 생기면 원본 → 이 파일 순서로 옮겨 적는다(반대 방향 금지).
 * ========================================================================== */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KBCretop = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (root) {
  'use strict';

  var VERSION = '2026-12-04a';
  var UNIT_MUL = { '원': 1, '천원': 1e3, '백만원': 1e6, '억원': 1e8 };
  var OCR_CONFUSE = { '총': '[총종]' };

  /* ── 문자 정규화 ─────────────────────────────────────────────── */
  function escRe(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function looseLabel(label) {
    return String(label).split('').map(function (ch) {
      if (ch === ' ') return '\\s*';
      return OCR_CONFUSE[ch] || escRe(ch);
    }).join('\\s*');
  }
  /* 전각문자·NBSP·표 구분선 등 OCR/PDF 잡음 제거 */
  function ocrClean(s) {
    return String(s == null ? '' : s)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[\u2010-\u2015\u2212\u00ad\u2011]/g, '-')      // PDF 유니코드 하이픈 → '-'
      .replace(/[，､]/g, ',').replace(/．/g, '.')
      .replace(/（/g, '(').replace(/）/g, ')')
      .replace(/[\u00a0\u2000-\u200b\u3000]/g, ' ')
      .replace(/[ⓘ]/g, '').replace(/\(\*\)/g, '')
      .replace(/[|｜]/g, ' ')
      .replace(/\r/g, '');
  }
  /* '5 , 4 8 1' → '5,481' (쉼표 주변 자간 되붙이기) */
  function joinDigitGaps(s) {
    return String(s).replace(/(\d)\s*,\s*(?=\d{3}(?!\d))/g, '$1,');
  }
  /* '4 8 , 2 0 0' → '48,200' (자간이 벌어진 숫자 되붙이기) */
  function mergeDigitGaps(s) {
    var cur = String(s == null ? '' : s), prev = null, guard = 0;
    while (cur !== prev && guard++ < 10) {
      prev = cur;
      cur = cur.replace(/(\d)\s+(?=[\d,])/g, '$1').replace(/(,)\s+(?=\d)/g, '$1');
    }
    return cur;
  }
  /* 숫자 토큰: 괄호 음수·△음수·쉼표·소수 허용.
     자간이 벌어진 PDF에서 '52,400'과 '49,800'이 '52,40049,800'처럼 붙어도
     3자리 쉼표 규칙으로 끊어 읽는다. */
  function numTokens(s) {
    var out = [];
    var t = String(s == null ? '' : s).replace(/[△▲]/g, '-');
    var re = /(\(\s*-?\d[\d,]*(?:\.\d+)?\s*\)|-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+(?:\.\d+)?)/g;
    var m;
    while ((m = re.exec(t)) !== null) out.push(m[0]);
    return out.map(function (t2) {
      var neg = t2.trim().charAt(0) === '(';
      var v = Number(t2.replace(/[(),\s]/g, ''));
      if (!isFinite(v)) return NaN;
      return neg ? -v : v;
    }).filter(function (v) { return !isNaN(v); });
  }

  /* ── 줄 정규화 ───────────────────────────────────────────────── */
  /* 자간이 벌어진 줄만 골라 셀 안의 공백을 붙인다. 열 구분(2칸 이상)은 유지. */
  function lineNormalize(line) {
    var toks = line.split(/\s+/).filter(Boolean);
    if (toks.length < 3) return line;
    var single = 0;
    for (var i = 0; i < toks.length; i++) if (toks[i].length === 1) single++;
    if (single / toks.length <= 0.5) return line;
    return line.split(/ {2,}/).map(function (c) { return c.replace(/\s+/g, ''); })
      .filter(Boolean).join(' ');
  }
  function buildDoc(raw) {
    var t = ocrClean(raw);
    var rawLines = t.split('\n');
    var lines = [], raws = [];
    for (var i = 0; i < rawLines.length; i++) {
      var r = rawLines[i].replace(/\t/g, '   ').replace(/\s+$/, '');
      if (!r.trim()) continue;
      lines.push(lineNormalize(r).replace(/\s{2,}/g, '  '));
      raws.push(r.replace(/\s{2,}/g, '  '));
    }
    return { lines: lines, raw: raws, text: t };
  }

  /* ── 단위 ────────────────────────────────────────────────────── */
  function unitIn(s) {
    var f = String(s || '').replace(/\s/g, '');
    var m = /단위[:：]?(억원|백만원|천원|원)/.exec(f);
    if (m) return UNIT_MUL[m[1]];
    var m2 = /(억원|백만원|천원)/.exec(f);
    if (m2) return UNIT_MUL[m2[1]];
    return null;
  }
  function unitNear(lines, idx) {
    var i;
    for (i = idx; i >= Math.max(0, idx - 15); i--) {
      var u = unitIn(lines[i]);
      if (u) return u;
    }
    for (i = 0; i < lines.length; i++) {
      var g = unitIn(lines[i]);
      if (g) return g;
    }
    return null;
  }

  /* ── 계정 행 찾기 ─────────────────────────────────────────────── */
  function rowRe(label) {
    return new RegExp('^(?:[0-9]{1,2}[.)]\\s*)?(?:[■□◦·∙•▸▶\\-]\\s*)?' + looseLabel(label) + '\\s*[:：]?\\s*(.*)$');
  }
  function findRows(doc, labels) {
    var hits = [], res = labels.map(rowRe);
    for (var i = 0; i < doc.lines.length; i++) {
      var line = doc.lines[i];
      for (var k = 0; k < res.length; k++) {
        var m = res[k].exec(line);
        if (!m) continue;
        var rest = (m[1] || '').replace(/\(?-?\d[\d.,]*\s*%/g, ' ');
        if (/^[가-힣]/.test(rest.trim())) continue;          // '매출액증가율' 같은 다른 계정 배제
        var vals = numTokens(rest);
        if (!vals.length && doc.lines[i + 1] && /^[-\d,.()△▲\s]+$/.test(doc.lines[i + 1])) {
          vals = numTokens(doc.lines[i + 1]);               // 라벨과 금액이 다른 줄인 표
        }
        if (!vals.length) continue;
        while (vals.length > 2 && Math.abs(vals[0]) < 100 && Math.abs(vals[1]) >= Math.max(10, Math.abs(vals[0]) * 5)) vals.shift();
        hits.push({ label: labels[k], i: i, vals: vals, unit: unitNear(doc.lines, i), line: line });
      }
    }
    return hits;
  }
  /* 값을 가장 많이 읽은 행을 고르고, 같은 개수면 더 정밀한 단위(원>천원>백만원)를 쓴다. */
  function pickHit(hits) {
    if (!hits.length) return null;
    var best = null;
    hits.forEach(function (h) {
      if (!best) { best = h; return; }
      var hn = Math.min(h.vals.length, 3), bn = Math.min(best.vals.length, 3);
      if (hn !== bn) { if (hn > bn) best = h; return; }
      if (!best.unit && h.unit) { best = h; return; }
      if (best.unit && h.unit && h.unit < best.unit) best = h;
    });
    return best;
  }
  function unitOf(hit) {
    if (hit.unit) return hit.unit;
    var mag = 0;
    hit.vals.forEach(function (v) { mag = Math.max(mag, Math.abs(v)); });
    return mag >= 1e6 ? 1 : 1e6;
  }
  function currentVal(hit, order) {
    if (!hit || !hit.vals.length) return null;
    return order === -1 ? hit.vals[hit.vals.length - 1] : hit.vals[0];
  }

  /* ── 표 열 순서·연도 ─────────────────────────────────────────── */
  /* 1 = 당기 먼저(최근→과거), -1 = 전기 먼저(과거→최근) */
  function colOrder(doc) {
    for (var i = 0; i < Math.min(doc.lines.length, 400); i++) {
      var c = doc.lines[i].replace(/\s/g, '');
      var a = c.indexOf('당기'), b = c.indexOf('전기');
      if (a >= 0 && b >= 0) return b < a ? -1 : 1;
      var ys = c.match(/20\d{2}/g);
      if (ys && ys.length >= 2) {
        var stripped = c.replace(/20\d{2}/g, '');
        if (!/\d/.test(stripped) || /재무|손익|당기|전기|기말|기초|년|월/.test(c)) {
          return Number(ys[0]) < Number(ys[1]) ? -1 : 1;
        }
      }
    }
    return 1;
  }
  /* 계정 행 바로 위(25줄)의 표 헤더로 열 순서를 정한다. 없으면 문서 기본값. */
  function colOrderNear(doc, idx) {
    for (var i = idx; i >= Math.max(0, idx - 25); i--) {
      var c = doc.lines[i].replace(/\s/g, '');
      var a = c.indexOf('당기'), b = c.indexOf('전기');
      if (a >= 0 && b >= 0) return b < a ? -1 : 1;
      var ys = c.match(/20\d{2}/g);
      if (ys && ys.length >= 2) {
        var stripped = c.replace(/20\d{2}/g, '');
        if (!/\d/.test(stripped) || /재무|손익|당기|전기|기말|기초|년|월/.test(c)) {
          return Number(ys[0]) < Number(ys[1]) ? -1 : 1;
        }
      }
    }
    return colOrder(doc);
  }
  function detectYears(doc) {
    for (var i = 0; i < Math.min(doc.lines.length, 400); i++) {
      var ys = doc.lines[i].match(/20\d{2}/g);
      if (!ys || ys.length < 3) continue;
      var uniq = [];
      ys.forEach(function (y) { if (uniq.indexOf(y) < 0) uniq.push(y); });
      if (uniq.length < 3) continue;
      var nums = uniq.slice(0, 3).map(Number);
      var max = Math.max.apply(null, nums), min = Math.min.apply(null, nums);
      if (max - min <= 4 && max - min >= 1) {
        return nums.sort(function (a, b) { return a - b; }).map(String);
      }
    }
    return [];
  }

  /* ── 텍스트 항목 ─────────────────────────────────────────────── */
  var STOP_WORDS = ['영문기업명', '영문명', '영문', '사업자번호', '법인번호', '대표이사', '대표자명', '대표자',
    '설립형태', '설립년', '설립일', '업종', '종업원수', '임직원', '매출액', '영업이익', '당기순이익',
    '자산총계', '부채총계', '자본총계', '현금및', '발행주식', '지분율', '주소', '소재지', '신용등급',
    '전화', '팩스', '결산', '기업명', '회사명', '상호'];
  var STOP_RE = STOP_WORDS.map(function (w) { return new RegExp(looseLabel(w)); });
  /* 값 뒤에 붙은 다른 라벨에서 자른다. 자간이 벌어진 값('영 문 기 업 명')도 인식. */
  function cutStop(v) {
    var best = -1;
    for (var i = 0; i < STOP_RE.length; i++) {
      var m = STOP_RE[i].exec(v);
      if (m && m.index > 0 && (best < 0 || m.index < best)) best = m.index;
    }
    return best > 0 ? v.slice(0, best) : v;
  }
  function hasStopWord(v) {
    for (var i = 0; i < STOP_RE.length; i++) if (STOP_RE[i].test(v)) return true;
    return false;
  }

  function tidyValue(v) {
    var s = String(v == null ? '' : v).replace(/^\s+/, '').replace(/\s+$/, '');
    var toks = s.split(/\s+/).filter(Boolean);
    if (toks.length >= 3) {
      var single = 0;
      toks.forEach(function (t) { if (t.length === 1) single++; });
      if (single / toks.length > 0.5) s = toks.join('');
    }
    return s.replace(/\s{2,}/g, ' ').trim();
  }
  function textField(doc, labels, opts) {
    opts = opts || {};
    var pass, p;
    for (pass = 0; pass < 2; pass++) {
      for (var i = 0; i < doc.raw.length; i++) {
        var raw = doc.raw[i];
        for (var k = 0; k < labels.length; k++) {
          /* 1회차: 줄 머리 라벨 / 2회차: 줄 중간 라벨('대표자명 김민수   종업원수 7명') */
          var pre = pass === 0 ? '^\\s*(?:[■□◦·∙•▸▶\\-]\\s*)?' : '(?:^|\\s)';
          var re = new RegExp(pre + looseLabel(labels[k]) + '(?![가-힣])\\s*[:：]?\\s*(.*)$');
          var m = re.exec(raw);
          if (!m) continue;
          if (pass === 1 && m[1] === undefined) continue;
          var v = (m[1] || '').trim();
          if (!v && pass === 0) {                      // 값이 다음 줄에 있는 표 서식
            var nx = doc.raw[i + 1];
            var t2 = nx ? nx.trim() : '';
            if (t2 && !/^[가-힣]{2,10}\s*[:：]?$/.test(t2)) v = t2;
          }
          if (!v) continue;
          if (opts.cut !== false) v = cutStop(v);
          v = tidyValue(v).replace(/^[:：\-\s]+/, '');
          if (!v) continue;
          if (opts.valid && !opts.valid(v)) continue;
          return { value: v, line: i };
        }
      }
    }
    return null;
  }
  function numField(doc, labels) {
    /* 라벨 뒤에 한글이 바로 이어지면 다른 계정('종업원수증가율')이다 → 제외 */
    var f = textField(doc, labels, {
      valid: function (v) { return /\d/.test(v) && !/^[가-힣]/.test(v.replace(/^\s+/, '')); }
    });
    if (!f) return null;
    var vals = numTokens(mergeDigitGaps(f.value).replace(/[^\d,.\-()△▲\s]/g, ' '));
    if (!vals.length) return null;
    return { value: vals[0], raw: f.value, line: f.line };
  }
  function pctField(doc, labels) {
    var f = textField(doc, labels, { cut: false, valid: function (v) { return /\d/.test(v) && !/^[가-힣]/.test(v.replace(/^\s+/, '')); } });
    if (!f) return null;
    var m = /(\d{1,3}(?:[.·]\d{1,2})?)\s*%/.exec(f.value) || /(\d{1,3}\.\d{1,2})/.exec(f.value);
    if (!m) return null;
    var v = Number(m[1].replace('·', '.'));
    if (!(v > 0 && v <= 100)) return null;
    return { value: v / 100, raw: m[0], line: f.line };
  }
  /* 주주현황 표에서 대표이사·최대주주의 지분율. 없으면 주주 블록의 최고 지분율. */
  function ownerPct(doc) {
    var direct = pctField(doc, ['대표지분율', '대표 지분율', '대표자지분율', '최대주주지분율', '최대주주 지분율']);
    if (direct) return direct;
    var idx = -1;
    for (var i = 0; i < doc.lines.length; i++) {
      var flat = doc.lines[i].replace(/\s/g, '');
      if (/주주현황|주요주주|주주구성/.test(flat)) { idx = i; break; }
    }
    var best = null;
    var from = idx >= 0 ? idx : 0, to = idx >= 0 ? Math.min(doc.lines.length, idx + 18) : doc.lines.length;
    for (var j = from; j < to; j++) {
      var l = doc.lines[j];
      var m = /(\d{1,3}(?:\.\d{1,2})?)\s*%/.exec(l);
      if (!m) continue;
      var v = Number(m[1]);
      if (!(v > 0 && v <= 100)) continue;
      if (/대표이사|최대주주|주요주주/.test(l)) return { value: v / 100, raw: m[0] };
      if (best == null || v > best.value * 100) best = { value: v / 100, raw: m[0] };
    }
    return best;
  }

  /* ── 기업인증: 라벨만 보고 '인증'으로 단정하지 않는다. 값(미인증/인증/일자)을 읽는다. */
  var CERT_DEFS = [
    ['venture', ['벤처기업', '벤처']],
    ['innobiz', ['이노비즈']],
    ['mainbiz', ['메인비즈']],
    ['rndDept', ['연구개발전담부서', '기업연구개발전담부서', '전담부서']],
    ['lab', ['기업부설연구소', '부설연구소']]
  ];
  function certStatusOf(t) {
    var s = String(t == null ? '' : t).replace(/\s/g, '');
    if (!s) return null;
    if (/미인증|미보유|미해당|해당없음|미신청|미등록|없음|^[-–—]+$|^무$|^N\/?A$/i.test(s)) return false;
    if (/(19|20)\d{2}[.\-\/년]/.test(s)) return true;
    if (/인증|보유|유효|확인|지정|등록/.test(s)) return true;
    return null;
  }
  function cellMatch(cell, labels) {
    var c = String(cell || '').replace(/\s/g, '');
    for (var i = 0; i < labels.length; i++) if (c === labels[i]) return true;
    return false;
  }
  function parseCerts(doc) {
    var out = {};
    var start = -1;
    for (var i = 0; i < doc.lines.length; i++) {
      var cells = doc.lines[i].split(/ {2,}/).map(function (c) { return c.trim(); }).filter(Boolean);
      var n = 0;
      CERT_DEFS.forEach(function (d) {
        if (cells.some(function (c) { return cellMatch(c, d[1]); })) n++;
      });
      if (n >= 2 || /기업인증/.test(doc.lines[i].replace(/\s/g, ''))) { start = i; break; }
    }
    if (start < 0) return out;
    var end = Math.min(doc.lines.length - 1, start + 8);
    /* 1) 열 표: 라벨 줄의 셀 위치 → 아래 값 줄의 같은 셀 */
    for (var li = start; li <= end; li++) {
      var hcells = doc.lines[li].split(/ {2,}/).map(function (c) { return c.trim(); }).filter(Boolean);
      var found = [];
      CERT_DEFS.forEach(function (d) {
        for (var ci = 0; ci < hcells.length; ci++) {
          if (cellMatch(hcells[ci], d[1])) { found.push({ key: d[0], cell: ci }); return; }
        }
      });
      if (found.length < 2) continue;
      for (var k = 1; k <= 2; k++) {
        var vl = doc.lines[li + k];
        if (!vl) break;
        var vcells = vl.split(/ {2,}/).map(function (c) { return c.trim(); });
        if (vcells.length < found.length) continue;
        found.forEach(function (f) {
          if (out[f.key] != null) return;
          var t = vcells[f.cell];
          if (t == null) t = vcells[vcells.length - 1];
          var st = certStatusOf(t);
          if (st != null) out[f.key] = st;
        });
      }
    }
    /* 2) 한 줄 서식: '벤처 미인증   이노비즈 인증' / '부설연구소 인증(2024-05-01)' */
    for (var l2 = start; l2 <= end; l2++) {
      var line = doc.lines[l2];
      CERT_DEFS.forEach(function (d) {
        if (out[d.key] != null) return;
        for (var x = 0; x < d[1].length; x++) {
          var p = line.indexOf(d[1][x]);
          if (p < 0) continue;
          var tail = line.slice(p + d[1][x].length, p + d[1][x].length + 24);
          var st = certStatusOf(tail);
          if (st != null) { out[d.key] = st; return; }
        }
      });
    }
    return out;
  }
  function dateField(doc) {
    var f = textField(doc, ['설립일자', '설립년월일', '설립년월', '설립일', '설립'], {
      cut: false, valid: function (v) { return /(19|20)\d{2}/.test(v); }
    });
    if (!f) return null;
    var m = /((?:19|20)\d{2})\s*[-.년\/]?\s*(\d{1,2})?\s*[-.월\/]?\s*(\d{1,2})?/.exec(f.value);
    if (!m) return null;
    var y = m[1], mo = m[2] ? String(Number(m[2])) : '1', d = m[3] ? String(Number(m[3])) : '1';
    if (Number(mo) < 1 || Number(mo) > 12) mo = '1';
    if (Number(d) < 1 || Number(d) > 31) d = '1';
    return { value: y + '-' + ('0' + mo).slice(-2) + '-' + ('0' + d).slice(-2), raw: f.value };
  }
  function creditField(doc) {
    var f = textField(doc, ['기업신용등급', '신용평가등급', '신용등급', '신용 등급'], { cut: false });
    if (f) {
      var m = /(EW|[A-D]{1,3}[+\-0]?|CR\d|NR)/.exec(f.value.toUpperCase());
      if (m) return { value: m[1] };
    }
    var flat = doc.text.replace(/\s+/g, ' ');
    var m2 = /(?:기업)?신용\s*등급\s*[:：]?\s*(EW|[A-D]{1,3}[+\-0]?|CR\d|NR)/.exec(flat);
    if (m2) return { value: m2[1] };
    var m3 = /현금흐름\s*등급\s*[:：]?\s*(CR\d|NR)/.exec(flat.replace(/\s+/g, ''));
    if (m3) return { value: m3[1] };
    return null;
  }

  /* ── 본 파서 ─────────────────────────────────────────────────── */
  var FIN_LABELS = {
    revenue: ['매출액', '영업수익', '매출수익', '수익(매출액)', '매출'],
    op: ['영업이익', '영업손실'],
    net: ['당기순이익', '당기순손익', '분기순이익', '당기순이익(손실)', '당기순손실', '순이익'],
    assets: ['자산총계', '자산 합계', '자산합계'],
    liabilities: ['부채총계', '부채 합계', '부채합계'],
    equity: ['자본총계', '자본 합계', '자본합계'],
    cash: ['현금및현금성자산', '현금 및 현금성자산', '현금성자산', '현금및예금', '현금예금'],
    curAssets: ['유동자산'],
    curLiab: ['유동부채'],
    capital: ['자본금', '납입자본금'],
    receivable: ['매출채권', '외상매출금'],
    inventory: ['재고자산'],
    shortDebt: ['단기차입금'],
    longDebt: ['장기차입금'],
    interest: ['이자비용'],
    depreciation: ['감가상각비']
  };
  var HIT_LABEL = {
    revenue: '매출액', op: '영업이익', net: '당기순이익', assets: '자산총계', liabilities: '부채총계',
    equity: '자본총계', cash: '현금성자산', curAssets: '유동자산', curLiab: '유동부채', capital: '자본금',
    receivable: '매출채권', inventory: '재고자산', shortDebt: '단기차입금', longDebt: '장기차입금',
    interest: '이자비용', depreciation: '감가상각비'
  };

  function parseDoc(doc) {
    var order = colOrder(doc);
    var out = {
      form: 'generic', letterSpaced: false, unit: null, order: order === 1 ? 'cur-first' : 'prev-first',
      years: detectYears(doc),
      company: {}, fin: { revenue: [null, null, null], op: [null, null, null], net: [null, null, null] },
      bs: {}, extra: {}, input: {}, hits: [], count: 0
    };
    /* 자간 흩어짐 여부(진단용) */
    var toks = doc.text.split(/\s+/).filter(Boolean), single = 0;
    toks.forEach(function (t) { if (t.length === 1) single++; });
    out.letterSpaced = toks.length > 25 && single / toks.length > 0.4;

    var hit = function (label) { out.hits.push(label); out.count++; };

    /* 기업 개요 */
    var nm = textField(doc, ['기업명', '회사명', '법인명', '상호', '기업체명'], {
      valid: function (v) {
        var s = v.replace(/\s/g, '');
        return s.length >= 2 && s.length <= 30 && /[가-힣A-Za-z]/.test(s)
          && !/^(기업|회사|법인|상호)$/.test(s) && !/[:：]$/.test(v) && !hasStopWord(v);
      }
    });
    if (nm) { out.company.name = nm.value; hit('회사명'); }
    else {
      var fm = /(\(주\)\s*[가-힣A-Za-z0-9&·]{1,20}|㈜\s*[가-힣A-Za-z0-9&·]{1,20}|[가-힣A-Za-z0-9&·]{2,20}\s*주식회사)/.exec(doc.text.replace(/\s+/g, ' '));
      if (fm) { out.company.name = fm[0].replace(/\s+/g, ''); if (out.company.name.indexOf('주식회사') < 0) out.company.name = fm[0].replace(/\s+/g, ' ').trim(); hit('회사명'); }
    }

    var compact = doc.text.replace(/\s/g, '');
    var bn = /(\d{3}-\d{2}-\d{5})/.exec(compact);
    if (bn) { out.company.bizNo = bn[1]; hit('사업자번호'); }
    var cn = /(\d{6}-\d{7})/.exec(compact);
    if (cn) { out.company.corpNo = cn[1]; hit('법인번호'); }

    var ceo = textField(doc, ['대표이사', '대표자명', '대표자', '대표'], {
      valid: function (v) {
        var s = v.replace(/\s/g, '');
        return /^[가-힣]{2,4}$/.test(s) && !/^(대표|이사|사장|회장)$/.test(s);
      }
    });
    if (ceo) { out.company.ceoName = ceo.value.replace(/\s/g, ''); hit('대표자'); }

    var fd = dateField(doc);
    if (fd) { out.company.founded = fd.value; hit('설립일'); }

    var ind = textField(doc, ['업종명', '주업종', '표준산업분류', '업종', '주요사업'], {
      valid: function (v) { return v.replace(/\s/g, '').length >= 2; }
    });
    if (ind) {
      out.company.industry = ind.value
        .replace(/^\s*\(\s*\d{1,2}\s*차\s*\)\s*/, '')
        .replace(/^\s*\(\s*[A-Z]?\d{2,6}\s*\)\s*/, '')
        .replace(/\s*\(\s*[A-Z]?\d{2,6}\s*\)\s*$/, '').trim();
      hit('업종');
    }

    var addr = textField(doc, ['본사주소', '사업장주소', '주소지', '소재지', '주소'], {
      valid: function (v) { return v.replace(/\s/g, '').length >= 4; }
    });
    if (addr) { out.company.region = addr.value.replace(/^\s*\(?\d{5}\)?\s*/, '').trim(); hit('주소'); }

    var emp = numField(doc, ['종업원수', '종업원 수', '임직원수', '상시근로자', '직원수']);
    if (emp) { out.company.employees = String(emp.value); hit('종업원수'); }

    var cg = creditField(doc);
    if (cg) { out.company.creditGrade = cg.value; hit('신용등급'); }

    var sh = numField(doc, ['발행주식총수', '총발행주식수', '발행주식수', '주식수']);
    if (sh && sh.value > 0) { out.input.shares = sh.value; hit('발행주식수'); }

    var pct = ownerPct(doc);
    if (pct) { out.input.holderPct = pct.value; hit('지분율'); }

    var certs = parseCerts(doc);
    if (Object.keys(certs).length) { out.company.certs = certs; hit('기업인증'); }

    /* 재무 — 손익 3개년 */
    ['revenue', 'op', 'net'].forEach(function (k) {
      var h = pickHit(findRows(doc, FIN_LABELS[k]));
      if (!h) return;
      var mul = unitOf(h);
      var ord = colOrderNear(doc, h.i);
      var vals = h.vals.slice(0, 3).map(function (v) { return Math.round(v * mul); });
      var arr = [null, null, null];
      if (ord === 1) { for (var j = 0; j < vals.length; j++) arr[2 - j] = vals[j]; }
      else { var base = 3 - vals.length; for (var j2 = 0; j2 < vals.length; j2++) arr[base + j2] = vals[j2]; }
      out.fin[k] = arr;
      out.unit = out.unit || unitOf(h);
      hit(HIT_LABEL[k]);
    });

    /* 재무 — 재무상태표(당기) */
    ['assets', 'liabilities', 'equity', 'cash'].forEach(function (k) {
      var h = pickHit(findRows(doc, FIN_LABELS[k]));
      if (!h) return;
      var v = currentVal(h, colOrderNear(doc, h.i));
      if (v == null) return;
      out.bs[k] = Math.round(v * unitOf(h));
      out.unit = out.unit || unitOf(h);
      hit(HIT_LABEL[k]);
    });

    /* 자본금 */
    var cap = pickHit(findRows(doc, FIN_LABELS.capital));
    if (cap) {
      var cv = cap.vals[0];
      if (cv != null && cv > 0) { out.company.capital = Math.round(cv * unitOf(cap)); hit('자본금'); }
    }

    /* 자산·부채·자본이 일부만 있으면 역산 */
    var b = out.bs;
    if (b.assets == null && b.liabilities != null && b.equity != null) b.assets = b.liabilities + b.equity;
    if (b.liabilities == null && b.assets != null && b.equity != null) b.liabilities = b.assets - b.equity;
    if (b.equity == null && b.assets != null && b.liabilities != null) b.equity = b.assets - b.liabilities;

    /* 서식 판정 */
    if (/기\s*업\s*종\s*합\s*보\s*고\s*서|KOREA\s*RATING|요\s*약\s*재\s*무/.test(doc.text)) out.form = 'cret';
    else if (/재\s*무\s*상\s*태\s*표|손\s*익\s*계\s*산\s*서|가\s*결\s*산|시\s*산\s*표/.test(doc.text)) out.form = 'statement';
    if (!out.unit) out.unit = unitNear(doc.lines, doc.lines.length - 1) || null;

    /* 단위 표기(라벨) */
    out.unitLabel = out.unit === 1 ? '원' : out.unit === 1e3 ? '천원' : out.unit === 1e6 ? '백만원' : out.unit === 1e8 ? '억원' : '';
    return out;
  }

  /* 텍스트 → 결과. 자간 정규화본과 원본 중 더 많이 읽힌 쪽을 쓴다. */
  function parseText(raw) {
    var a = parseDoc(buildDoc(raw));
    if (a.count >= 4) return a;
    var b = parseDoc(buildDoc(String(raw || '').split('\n').map(lineNormalize).join('\n')));
    return b.count > a.count ? b : a;
  }

  /* ── 브라우저: pdf.js 텍스트 추출 ────────────────────────────── */
  function loadScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = res;
      s.onerror = function () { rej(new Error('스크립트를 불러오지 못했습니다: ' + src)); };
      document.head.appendChild(s);
    });
  }
  function ensurePdf() {
    /* 로컬 벤더링: pdf.js는 index.html이 js/vendor/pdf.min.js로 먼저 싣는다.
       없으면 외부 CDN을 부르지 않고 실패한다(프라이버시 문구와 충돌 방지). */
    if (root.pdfjsLib) return Promise.resolve(root.pdfjsLib);
    return Promise.reject(new Error('PDF 모듈을 불러오지 못했습니다.'));
  }
  /* 각 쪽을 y좌표 기준으로 줄바꿈해 읽는다(자간이 벌어진 PDF도 줄 구조 유지). */
  function readPdfText(file, maxPages, onPage) {
    return ensurePdf().then(function (pdfjs) {
      return file.arrayBuffer().then(function (buf) {
        return pdfjs.getDocument({ data: new Uint8Array(buf) }).promise;
      }).then(function (pdf) {
        var n = Math.min(pdf.numPages, maxPages || 40), chain = Promise.resolve(), pages = [];
        for (var p = 1; p <= n; p++) {
          (function (no) {
            chain = chain.then(function () {
              return pdf.getPage(no).then(function (page) { return page.getTextContent(); }).then(function (tc) {
                /* y좌표로 행을 묶고, x간격으로 열을 나눠 표 구조를 살린다.
                   자간이 벌어진 PDF도 '  ' 단위의 열 구분이 유지된다. */
                var rows = [], cur = null;
                tc.items.forEach(function (it) {
                  var tr = it.transform || [0, 0, 0, 0, 0, 0];
                  var y = tr[5], x = tr[4], w = it.width || 0;
                  if (!cur || Math.abs(y - cur.y) > 3) { cur = { y: y, items: [] }; rows.push(cur); }
                  cur.items.push({ x: x, w: w, s: it.str });
                });
                var lines = rows.map(function (r) {
                  r.items.sort(function (a, b) { return a.x - b.x; });
                  var line = '', prevEnd = null;
                  r.items.forEach(function (it) {
                    if (!it.s) return;
                    if (!it.s.trim()) {                 // 공백 글리프: 폭이 넓으면 열 구분
                      if (it.w > 8) line += '   ';
                      else if (line && !/ $/.test(line)) line += ' ';
                      prevEnd = it.x + it.w;
                      return;
                    }
                    if (prevEnd != null) {
                      var gap = it.x - prevEnd;
                      if (gap > 9) line += '   ';
                      else if (gap > 1.2 && line && !/ $/.test(line)) line += ' ';
                    }
                    line += it.s;
                    prevEnd = it.x + it.w;
                  });
                  return line;
                }).filter(function (l) { return l.trim(); });
                var pageText = lines.join('\n');
                pages.push(pageText);
                if (onPage) {
                  try { onPage(no, pageText, n, pageText.replace(/[\s\u00a0]/g, '').length); } catch (e) {}
                }
              });
            });
          })(p);
        }
        return chain.then(function () {
          var text = pages.join('\n');
          return { text: text, pages: pdf.numPages, readPages: n, eff: text.replace(/[\s\u00a0]/g, '').length, pdf: pdf };
        });
      });
    });
  }

  /* ── 브라우저: OCR 폴백 (Tesseract.js kor+eng) ───────────────── */
  function tessAssets() {
    var a = root.KBCretopAssets || {};
    var base = a.tesseractBase || 'js/vendor/tesseract/';
    return {
      script: a.tesseract || (base + 'tesseract.min.js'),
      worker: a.worker || (base + 'worker.min.js'),
      core: a.core || base,
      lang: a.lang || 'js/vendor/tessdata'
    };
  }
  function ensureTesseract() {
    if (root.Tesseract) return Promise.resolve(root.Tesseract);
    return loadScript(tessAssets().script).then(function () {
      return root.Tesseract;
    });
  }
  function ocrPdf(pdf, pages, onStatus) {
    return ensureTesseract().then(function (T) {
      var worker = null, asset = tessAssets();
      var start = T.createWorker('kor+eng', 1, {
        workerPath: asset.worker, corePath: asset.core, langPath: asset.lang, workerBlobURL: false
      }).then(function (w) { worker = w; return w; }).catch(function () { return null; });
      var out = [], chain = Promise.resolve();
      for (var p = 1; p <= pages; p++) {
        (function (no) {
          chain = chain.then(function () {
            if (onStatus) onStatus('스캔 PDF · 한국어 OCR (' + no + '/' + pages + '쪽)…');
            return pdf.getPage(no).then(function (page) {
              var vp = page.getViewport({ scale: 2.0 });
              var cv = document.createElement('canvas');
              cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
              var ctx = cv.getContext('2d');
              ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
              return page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
                return start.then(function (w) {
                  return (w ? w.recognize(cv) : T.recognize(cv, 'kor+eng')).then(function (r) {
                    out.push((r && r.data && r.data.text) || '');
                  }).catch(function () { out.push(''); });
                });
              });
            });
          });
        })(p);
      }
      return chain.then(function () {
        if (worker) { try { worker.terminate(); } catch (e) {} }
        return { text: out.join('\n'), pages: pages };
      });
    });
  }

  /* ── 파일 한 건 분석: 텍스트 → (필요 시) OCR → 파싱 ─────────── */
  function analyzeFile(file, onStatus) {
    var st = onStatus || function () {};
    return readPdfText(file, 40).then(function (r) {
      var parsed = parseText(r.text);
      var scanned = r.eff < 160 || (r.eff / Math.max(1, r.readPages)) < 40;
      if (!scanned && parsed.count >= 3) {
        return { parsed: parsed, pages: r.pages, ocr: false, text: r.text, scanned: false };
      }
      st(scanned ? '스캔본으로 보입니다 · 한국어 OCR 준비 중…' : '인식 항목이 적어 OCR을 함께 시도합니다…');
      var n = Math.min(r.pages, 4);
      return ocrPdf(r.pdf, n, st).then(function (o) {
        var p2 = parseText(o.text);
        var best = p2.count > parsed.count ? p2 : parsed;
        best.ocr = true;
        return { parsed: best, pages: r.pages, ocrPages: n, ocr: true, text: o.text, textParsed: parsed, scanned: scanned };
      }).catch(function (e) {
        return { parsed: parsed, pages: r.pages, ocr: false, ocrError: (e && e.message) || String(e), text: r.text, scanned: scanned };
      });
    });
  }

  return {
    version: VERSION,
    parse: parseText,
    parseDoc: function (raw) { return parseDoc(buildDoc(raw)); },
    normalizeLine: lineNormalize,
    mergeDigitGaps: mergeDigitGaps,
    numTokens: numTokens,
    unitIn: unitIn,
    readPdfText: readPdfText,
    ocrPdf: ocrPdf,
    tessAssets: tessAssets,
    analyzeFile: analyzeFile
  };
});
