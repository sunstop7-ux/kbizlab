/* ============================================================================
 * KbizLab 기업 통합진단 · 크레탑 PDF → 폼 (js/cretop-pdf.js)
 *  ① PDF를 올리면 쪽마다 텍스트 레이어를 먼저 읽고(진행률 p/N), 읽는 대로 항목을 채운다.
 *  ② 글자층이 거의 없는 스캔(이미지) PDF면 브라우저 안 Tesseract.js(kor+eng)로 자동 전환한다.
 *  ③ 파싱은 js/vendor/cretop-pdf.js(KBCretop — 크레탑360·SUITE·지원레이더와 같은 파서) 하나만 쓴다.
 *     여기서 새 필드 정의를 만들지 않는다: 파서가 내놓은 값만 폼 칸에 옮긴다.
 *  ④ 파일은 서버로 나가지 않는다. pdf.js·Tesseract 모두 이 사이트 안에서만 불러온다.
 *
 *  DOM을 직접 만지지 않는다(화면은 app.js). 그래서 node 테스트에서 그대로 부를 수 있다.
 * ========================================================================== */
(function (root, factory) {
  var api = factory(root);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.KB_CRETOP_PDF = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function (root) {
  'use strict';

  var MAX_MB = 30;              // 파일 1개 상한
  var MAX_PAGES = 20;           // 읽는 쪽 상한(텍스트·OCR 모두)
  var SCANNED_TOTAL = 160;      // 문서 전체 유효 글자수 하한
  var SCANNED_PER_PAGE = 40;    // 쪽당 평균 유효 글자수 하한
  var OCR_SCALE = 3.0;          // 쪽 렌더 배율(3배 + 이진화 · 작은 표 글자 인식률)

  /* ── 필드 정의 ─────────────────────────────────────────────────────────
     왼쪽: 폼 칸 이름(js/app.js의 setFields가 쓰는 이름)
     오른쪽: 크레탑 파서 결과(parseDoc)에서 그대로 꺼내는 값 — 추정·보간 없음.
     앞의 11개는 대표님이 지정한 순서(기업명→사업자번호→업종→매출→영업이익→당기순이익→
     자산→부채→자본→주식수→주주지분)이고, 뒤는 같은 파서가 함께 읽는 값이다. */
  var FIELDS = [
    { field: 'companyName', label: '기업명', kind: 'text', get: function (p) { return p.company.name; } },
    { field: 'bizNo', label: '사업자번호', kind: 'text', get: function (p) { return p.company.bizNo; } },
    { field: 'industryText', label: '업종', kind: 'text', get: function (p) { return p.company.industry; } },
    /* 업종 글자를 인증 판정용 분류로 옮긴 값(크레탑 텍스트 경로와 같은 방식). 글자 분류라 '확인 필요'로 올린다. */
    { field: 'industry', label: '업종(분류)', kind: 'text', derived: true, get: function (p) {
        var t = p.company.industry;
        if (!t || !root.KB_PARSE || !root.KB_PARSE.guessIndustry) return null;
        return root.KB_PARSE.guessIndustry(t);
      } },
    { field: 'revenue', label: '매출액', kind: 'money', get: function (p) { return p.fin.revenue[2]; } },
    { field: 'opIncome', label: '영업이익', kind: 'money', get: function (p) { return p.fin.op[2]; } },
    { field: 'netIncome0', label: '당기순이익', kind: 'money', get: function (p) { return p.fin.net[2]; } },
    { field: 'assets', label: '자산총계', kind: 'money', get: function (p) { return p.bs.assets; } },
    { field: 'liabilities', label: '부채총계', kind: 'money', get: function (p) { return p.bs.liabilities; } },
    { field: 'equity', label: '자본총계', kind: 'money', get: function (p) { return p.bs.equity; } },
    { field: 'shares', label: '발행주식수', kind: 'int', get: function (p) { return p.input.shares; } },
    { field: 'repOwnPct', label: '최대주주 지분율', kind: 'pct', get: function (p) { var v = p.input.holderPct; return v == null ? null : v * 100; } },
    /* 같은 파서가 함께 읽는 값(폼에 대응 칸이 있는 것만) */
    { field: 'repName', label: '대표자', kind: 'text', get: function (p) { return p.company.ceoName; } },
    { field: 'openDate', label: '개업일(설립일)', kind: 'date', get: function (p) { return p.company.founded; } },
    { field: 'capital', label: '자본금', kind: 'money', get: function (p) { return p.company.capital; } },
    { field: 'employees', label: '상시근로자 수', kind: 'int', get: function (p) { return p.company.employees == null ? null : Number(p.company.employees); } },
    { field: 'netIncome1', label: '당기순이익(전기)', kind: 'money', get: function (p) { return p.fin.net[1]; } },
    { field: 'netIncome2', label: '당기순이익(전전기)', kind: 'money', get: function (p) { return p.fin.net[0]; } }
  ];

  /* 핵심 항목 — 하나도 못 읽으면 아무 값도 채우지 않는다(요청 ⑤). */
  var CORE = ['revenue', 'opIncome', 'netIncome0', 'assets', 'liabilities', 'equity', 'shares', 'repOwnPct'];

  function clean(v) {
    return String(v == null ? '' : v).replace(/\s+/g, ' ').trim();
  }

  /* 파서 결과 → 폼 필드 배열. 값이 없으면 넣지 않는다(0은 넣는다). */
  function collectFields(parsed) {
    var out = [];
    if (!parsed) return out;
    FIELDS.forEach(function (d) {
      var v;
      try { v = d.get(parsed); } catch (e) { v = null; }
      if (v == null) return;
      if (d.kind === 'text' || d.kind === 'date') {
        v = clean(v);
        if (!v) return;
        if (d.kind === 'date' && !/^\d{4}-\d{2}-\d{2}$/.test(v)) return;
      } else {
        v = Number(v);
        if (!isFinite(v)) return;
        if (d.kind === 'money' || d.kind === 'int') v = Math.round(v);
        if (d.kind === 'pct') {
          if (!(v > 0 && v <= 100)) return;             // 지분율 0~100% 밖은 버린다
          v = Math.round(v * 10) / 10;
        }
        if (d.kind === 'int' && v <= 0) return;
      }
      var item = { field: d.field, label: d.label, value: v, kind: d.kind };
      if (d.derived) { item.derived = true; item.needsCheck = true; }
      out.push(item);
    });
    return out;
  }

  function coreCount(fields) {
    var n = 0;
    (fields || []).forEach(function (f) { if (CORE.indexOf(f.field) >= 0) n++; });
    return n;
  }

  /* 글자층 유무로 텍스트/OCR 경로를 고른다. effs = 쪽별 유효 글자수. */
  function decideMode(effs) {
    var list = (effs || []).filter(function (v) { return typeof v === 'number'; });
    if (!list.length) return 'empty';
    var total = list.reduce(function (a, b) { return a + b; }, 0);
    if (total < SCANNED_TOTAL || total / list.length < SCANNED_PER_PAGE) return 'ocr';
    return 'text';
  }

  /* ── OCR 숫자 보정 ────────────────────────────────────────────────────
     Tesseract가 숫자 자리에 남기는 글자를 숫자로 되돌린다.
       · 숫자 사이에 낀 글자: 1O0 → 100, 3S0 → 350, 2B0 → 280
       · 쉼표 뒤 덩어리: 1,OOO → 1,000
       · 토큰 맨 앞의 l·I·|: l2,300 → 12,300
     영문 이름(예: ISO9001)이나 한글·연도 표기는 건드리지 않는다. */
  var DIGIT_MAP = { O: '0', o: '0', D: '0', l: '1', I: '1', '|': '1', i: '1', S: '5', s: '5', B: '8', Z: '2', G: '6' };
  function mapChars(s) {
    return String(s).replace(/[OoDlI|iSsBZG]/g, function (c) { return DIGIT_MAP[c] || c; });
  }
  function ocrFixText(text) {
    var t = String(text == null ? '' : text)
      .replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/[，､]/g, ',');
    /* 1) 숫자-글자-숫자 : 1O0, 2B0 */
    t = t.replace(/(\d)([OoDlIiSsBZG]{1,3})(?=\d)/g, function (m, a, b) { return a + mapChars(b); });
    /* 2) 쉼표 뒤 3자리 덩어리의 글자 : ,OOO */
    t = t.replace(/(,)([0-9OoDlIiSsBZG]{3})(?![\w가-힣])/g, function (m, c, b) {
      return c + (/[OoDlIiSsBZG]/.test(b) ? mapChars(b) : b);
    });
    /* 2-2) 숫자 끝에 붙은 글자 : 6789O → 67890, 5O → 50 (한글·긴 영문 단어는 제외) */
    t = t.replace(/(\d)([OoDlIiSsBZG]{1,2})(?![\w가-힣])/g, function (m, a, b) { return a + mapChars(b); });
    /* 2-3) 천 단위를 마침표로 읽은 경우 : 12.800 → 12,800 / 1.200,000 → 1,200,000
       (소수 두 자리 62.08 같은 표기는 건드리지 않는다) */
    t = t.replace(/(\d)\.(\d{3})(?![\d])/g, '$1,$2');
    /* 3) 토큰 맨 앞 l·I·| + 숫자 : l2,300 */
    t = t.replace(/(^|[\s(])([lI|])(?=\d[\d,]{2,})/g, function (m, pre) { return pre + '1'; });
    /* 4) OCR이 하이픈을 지운 사업자번호 : 123 45 67890 → 123-45-67890 */
    t = t.replace(/(\d{3})[\s.·]?(\d{2})[\s.·]?(\d{5})(?!\d)/g, '$1-$2-$3');
    /* 5) 퍼센트 기호를 @·4·¢로 읽은 경우 : 62.0@ → 62.0% */
    t = t.replace(/(\d)\s*[@¢]/g, '$1%');
    /* 6) 표 라벨에서 자주 나오는 글자 혼동 — 파서가 계정 행을 찾도록 되돌린다.
       (종/총, 을/율, 이/아 는 OCR이 가장 자주 바꿔 읽는 짝이다) */
    t = t.replace(/자산종계|자산총계|자산 중계/g, '자산총계')
      .replace(/부채종계|부채 중계/g, '부채총계')
      .replace(/자본종계|자본 중계/g, '자본총계')
      .replace(/발행주식종수|발행주식 총수/g, '발행주식총수')
      .replace(/지분올|지분율|지분 율/g, '지분율')
      .replace(/대표아사|대표 이사/g, '대표이사')
      .replace(/대표지분을|대표 지분율/g, '대표지분율');
    return t;
  }

  /* ── 값 점검(오탐 방지) — 확인 필요 사유를 만든다 ──────────────────── */
  function sanity(fields, opt) {
    var by = {}, reasons = [];
    (fields || []).forEach(function (f) { by[f.field] = f; });
    var a = by.assets, l = by.liabilities, e = by.equity;
    if (a && l && e) {
      var gap = a.value - (l.value + e.value);
      if (Math.abs(gap) > Math.max(1000000, Math.abs(a.value) * 0.01)) {
        reasons.push('자산(' + a.value.toLocaleString('ko-KR') + ') ≠ 부채+자본(' + (l.value + e.value).toLocaleString('ko-KR') + ')');
        by.assets.needsCheck = by.liabilities.needsCheck = by.equity.needsCheck = true;
      }
    }
    ['revenue', 'assets'].forEach(function (k) {
      var f = by[k];
      if (f && Math.abs(f.value) > 0 && Math.abs(f.value) < 100000) {
        reasons.push(f.label + '이 10만원 미만 — 단위 표기 확인');
        f.needsCheck = true;
      }
    });
    var sh = by.shares;
    if (sh && sh.value > 2000000000) { reasons.push('발행주식수가 20억주를 넘습니다 — 자릿수 확인'); sh.needsCheck = true; }
    /* 자릿수가 커도 매출 대비 자산이 100배를 넘으면 단위 표기를 잘못 읽은 경우가 많다 */
    if (by.assets && by.revenue && by.revenue.value > 0 && by.assets.value > by.revenue.value * 100) {
      reasons.push('자산이 매출의 100배를 넘습니다 — 단위(천원·백만원) 확인');
      by.assets.needsCheck = true;
    }
    ['assets', 'revenue'].forEach(function (k) {
      var f = by[k];
      if (f && Math.abs(f.value) >= 1e13) { reasons.push(f.label + '이 10조원 이상 — 단위·자릿수 확인'); f.needsCheck = true; }
    });
    if (opt && opt.ocr) {
      (fields || []).forEach(function (f) { f.ocr = true; f.needsCheck = true; });
    }
    return reasons;
  }

  /* ── 파일 검증 ─────────────────────────────────────────────────────── */
  function validateFile(file) {
    if (!file) return { ok: false, message: '파일이 없습니다.' };
    var name = String(file.name || '');
    var ext = (name.split('.').pop() || '').toLowerCase();
    var type = String(file.type || '');
    if (ext !== 'pdf') {
      return { ok: false, message: 'PDF만 올릴 수 있습니다(' + (name ? '.' + ext + ' 파일' : '다른 형식') + '). 크레탑360에서 PDF로 저장한 파일을 올려 주세요.' };
    }
    if (type && type !== 'application/pdf' && type !== 'application/x-pdf' && type !== 'application/octet-stream') {
      return { ok: false, message: 'PDF가 아닌 파일로 보입니다(' + type + '). 크레탑360에서 PDF로 저장한 파일을 올려 주세요.' };
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return { ok: false, message: '파일이 ' + (file.size / 1024 / 1024).toFixed(1) + 'MB입니다. ' + MAX_MB + 'MB 이하 PDF 한 개만 올릴 수 있습니다.' };
    }
    return { ok: true };
  }

  /* 스캔본을 OCR할 때 '이미지 PDF'라고 화면에 알리는 문구 */
  var OCR_NOTICE = '이미지 PDF — 글자인식(OCR)으로 읽습니다';
  var OCR_ETA = '페이지당 3~8초, 모바일은 더 오래 걸립니다';

  /* pdf.js 준비(이미 index.html이 js/vendor/pdf.min.js를 실었다) */
  function ensurePdf() {
    var lib = root.pdfjsLib;
    if (!lib) return null;
    try {
      if (!lib.GlobalWorkerOptions.workerSrc) lib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js';
    } catch (e) { }
    return lib;
  }

  function loadScriptOnce(src, flag) {
    return new Promise(function (res, rej) {
      if (root[flag]) { res(); return; }
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { rej(new Error('OCR 엔진을 불러오지 못했습니다(' + src + ').')); };
      document.head.appendChild(s);
    });
  }

  function grayBinarize(canvas) {
    var ctx = canvas.getContext('2d', { willReadFrequently: true });
    var w = canvas.width, h = canvas.height;
    if (!w || !h) return canvas;
    var img = ctx.getImageData(0, 0, w, h), d = img.data, i, x, y;
    var n = w * h, g = new Uint8Array(n);
    for (i = 0, n = 0; i < d.length; i += 4, n++) {
      g[n] = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000;
    }
    /* 1) 국소 평균(적분영상) — 사진처럼 한쪽이 어두운 스캔도 글자를 살린다 */
    var W = w + 1, integ = new Float64Array(W * (h + 1));
    for (y = 0; y < h; y++) {
      var row = 0;
      for (x = 0; x < w; x++) {
        row += g[y * w + x];
        integ[(y + 1) * W + (x + 1)] = integ[y * W + (x + 1)] + row;
      }
    }
    var R = Math.max(12, Math.round(Math.min(w, h) / 40));   // 창 반지름(글자 회쌍이 담기게)
    var total = 0;
    for (i = 0; i < n; i++) total += g[i];
    var globalMean = total / Math.max(1, n);
    /* 2) 국소 평균보다 충분히 어두운 픽셀만 글자(검정). 나머지는 흰색 */
    var out = new Uint8Array(n);
    for (y = 0; y < h; y++) {
      var y1 = Math.max(0, y - R), y2 = Math.min(h, y + R + 1);
      for (x = 0; x < w; x++) {
        var x1 = Math.max(0, x - R), x2 = Math.min(w, x + R + 1);
        var area = (y2 - y1) * (x2 - x1);
        var sum = integ[y2 * W + x2] - integ[y1 * W + x2] - integ[y2 * W + x1] + integ[y1 * W + x1];
        var lm = sum / Math.max(1, area);
        var v2 = g[y * w + x];
        var k = Math.max(8, Math.min(26, (globalMean - lm) * 0.25 + 12));
        var th = Math.max(60, lm - k);
        out[y * w + x] = v2 < th ? 0 : 255;
      }
    }
    /* 3) 3x3 잡음 제거(열화 잡티가 글자로 둔갑하지 않게) — 검정 이웃이 2개 미만이면 흰색 */
    var clean = new Uint8Array(n);
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        var idx = y * w + x;
        if (out[idx] !== 0) { clean[idx] = 255; continue; }
        var dark = 0;
        for (var dy = -1; dy <= 1; dy++) {
          var yy = y + dy; if (yy < 0 || yy >= h) continue;
          for (var dx = -1; dx <= 1; dx++) {
            var xx = x + dx; if (xx < 0 || xx >= w) continue;
            if (out[yy * w + xx] === 0) dark++;
          }
        }
        clean[idx] = dark >= 3 ? 0 : 255;
      }
    }
    for (i = 0, n = 0; i < d.length; i += 4, n++) {
      var on = globalMean < 90 ? 255 - clean[n] : clean[n];   // 문서가 전체적으로 어두우면 반전
      d[i] = d[i + 1] = d[i + 2] = on; d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return canvas;
  }

  function makeWorker(logger, psm) {
    var A = (root.KBCretop && root.KBCretop.tessAssets) ? root.KBCretop.tessAssets() : null;
    var base = A || { script: 'js/vendor/tesseract/tesseract.min.js', worker: 'js/vendor/tesseract/worker.min.js', core: 'js/vendor/tesseract/', lang: 'js/vendor/tessdata' };
    return loadScriptOnce(base.script, 'Tesseract').then(function () {
      return root.Tesseract.createWorker('kor+eng', 1, {
        workerPath: base.worker,
        corePath: base.core,
        langPath: base.lang,
        workerBlobURL: false,
        logger: logger || function () { },
        errorHandler: function (e) { try { console.warn('[cretop-ocr]', e); } catch (x) { } }
      });
    }).then(function (w) {
      return w.setParameters({ tessedit_pageseg_mode: String(psm || '6'), preserve_interword_spaces: '1' })
        .catch(function () { return null; }).then(function () { return w; });
    });
  }

  /* PDF 파일 → 쪽별 텍스트(1단계) */
  function readPages(file, onPage, onProgress) {
    var KBP = root.KBCretop;
    return new Promise(function (resolve, reject) {
      var fr = new FileReader();
      fr.onload = function () {
        resolve(new Uint8Array(fr.result));
      };
      fr.onerror = function () { reject(new Error('파일을 읽지 못했습니다.')); };
      fr.readAsArrayBuffer(file);
    }).then(function (buf) {
      var lib = ensurePdf();
      if (!lib) throw new Error('PDF 모듈을 불러오지 못했습니다.');
      var task = lib.getDocument({ data: buf, isEvalSupported: false });
      return task.promise.catch(function (e) { throw classifyError(e); }).then(function (pdf) {
        var n = Math.min(pdf.numPages, MAX_PAGES), chain = Promise.resolve(), pages = [], effs = [];
        for (var p = 1; p <= n; p++) {
          (function (no) {
            chain = chain.then(function () {
              return pdf.getPage(no).then(function (page) {
                return page.getTextContent().then(function (tc) {
                  /* y좌표로 행을, x간격으로 열을 묶어 표 구조를 살린다(파서가 '   '로 열을 나눈다). */
                  var rows = [], cur = null;
                  tc.items.forEach(function (it) {
                    if (!it.str) return;
                    var tr = it.transform || [0, 0, 0, 0, 0, 0];
                    var y = tr[5], x = tr[4], w = it.width || 0;
                    if (!cur || Math.abs(y - cur.y) > 3) { cur = { y: y, items: [] }; rows.push(cur); }
                    cur.items.push({ x: x, w: w, s: it.str });
                  });
                  var lines = rows.map(function (r) {
                    r.items.sort(function (a, b) { return a.x - b.x; });
                    var line = '', prev = null;
                    r.items.forEach(function (it) {
                      if (!it.s.trim()) {
                        if (it.w > 8) line += '   ';
                        else if (line && !/ $/.test(line)) line += ' ';
                        prev = it.x + it.w; return;
                      }
                      if (prev != null) {
                        var gap = it.x - prev;
                        if (gap > 9) line += '   ';
                        else if (gap > 1.2 && line && !/ $/.test(line)) line += ' ';
                      }
                      line += it.s; prev = it.x + it.w;
                    });
                    return line;
                  }).filter(function (l) { return l.trim(); });
                  var text = lines.join('\n');
                  var eff = text.replace(/[\s\u00a0]/g, '').length;
                  pages.push(text); effs.push(eff);
                  if (onPage) onPage(no, text, n, eff);
                  if (onProgress) onProgress(no, n, eff);
                  /* 쪽을 다 읽었으면 즉시 놓아준다(20쪽에서도 탭이 버티도록) */
                  try { page.cleanup(); } catch (e) { }
                  return null;
                });
              });
            });
          })(p);
        }
        return chain.then(function () {
          return { pdf: pdf, pages: pages, effs: effs, numPages: pdf.numPages, readPages: n };
        });
      });
    });
  }

  /* 쪽 렌더 → 이진화 → OCR. 쪽마다 canvas를 즉시 버린다. */
  function ocrDocument(pdf, count, ctx, onPageText, onPercent, opt) {
    var worker = null, chain = Promise.resolve(), texts = [], seconds = [], curPage = 0;
    var scale = (opt && opt.scale) || OCR_SCALE;
    return makeWorker(function (m) {
      if (worker && onPercent && m && m.status === 'recognizing text') {
        onPercent(Math.max(0, Math.min(1, m.progress || 0)), curPage);
      }
    }, opt && opt.psm).then(function (w) {
      worker = w;
      for (var p = 1; p <= count; p++) {
        (function (no) {
          chain = chain.then(function () {
            var t0 = Date.now();
            curPage = no;
            if (ctx.onStage) ctx.onStage('ocr-page', no, count);
            return pdf.getPage(no).then(function (page) {
              var vp = page.getViewport({ scale: scale });
              var cv = document.createElement('canvas');
              cv.width = Math.round(vp.width); cv.height = Math.round(vp.height);
              var g = cv.getContext('2d', { willReadFrequently: true });
              g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height);
              return page.render({ canvasContext: g, viewport: vp }).promise.then(function () {
                grayBinarize(cv);
                return worker.recognize(cv).then(function (r) {
                  var txt = ocrFixText((r && r.data && r.data.text) || '');
                  texts.push(txt);
                  seconds.push((Date.now() - t0) / 1000);
                  if (onPageText) onPageText(no, txt, count);
                  return null;
                });
              }).then(function () {
                /* 렌더·인식이 끝난 쪽의 픽셀을 즉시 해제 */
                try { cv.width = 0; cv.height = 0; } catch (e) { }
                try { page.cleanup(); } catch (e) { }
              });
            });
          });
        })(p);
      }
      return chain;
    }).then(function () {
      if (worker) { try { worker.terminate(); } catch (e) { } }
      return { texts: texts, seconds: seconds };
    }, function (err) {
      if (worker) { try { worker.terminate(); } catch (e) { } }
      throw err;
    });
  }

  function classifyError(e) {
    var name = String((e && e.name) || ''), msg = String((e && e.message) || e || '');
    var err = new Error(msg);
    if (/Password/i.test(name) || /password/i.test(msg)) {
      err.message = '암호가 걸린 PDF입니다. 크레탑360에서 암호 없이 다시 저장한 PDF를 올려 주세요(암호를 풀어 드리지는 않습니다).';
      err.kind = 'password';
    } else if (/InvalidPDF/i.test(name) || /Invalid PDF|InvalidPDF|structure/i.test(msg)) {
      err.message = 'PDF가 손상되었거나 PDF 파일이 아닙니다. 원본을 다시 내려받아 올려 주세요.';
      err.kind = 'corrupt';
    } else {
      err.kind = 'unknown';
    }
    return err;
  }

  function fmtSec(sec) {
    if (!sec || !isFinite(sec)) return '—';
    if (sec < 90) return sec.toFixed(0) + '초';
    return (sec / 60).toFixed(1) + '분';
  }

  /* ── 파일 한 건 분석 ───────────────────────────────────────────────────
     opts.onProgress({stage, page, pages, pct, eff})
     opts.onFields(fields, addedKeys) — 쪽을 읽는 대로 갱신
     opts.onMode('text'|'ocr') — 경로가 정해질 때
     resolve({ mode, pages, readPages, fields, reasons, parsed, ocrPages, seconds }) */
  function analyze(file, opts) {
    var o = opts || {};
    var onProgress = o.onProgress || function () { };
    var onFields = o.onFields || function () { };
    var onMode = o.onMode || function () { };
    var check = validateFile(file);
    if (!check.ok) {
      var ve = new Error(check.message); ve.kind = 'format';
      return Promise.reject(ve);
    }
    var KBP = root.KBCretop;
    if (!KBP) return Promise.reject(new Error('크레탑 파서를 불러오지 못했습니다.'));

    var acc = '';                       // 누적 텍스트
    var seen = {};                      // 이미 올린 필드
    var lastParsed = null;
    var textFields = [];

    function absorb(pageText, source) {
      acc += (acc ? '\n' : '') + pageText;
      var parsed;
      try { parsed = KBP.parse(acc); } catch (e) { parsed = null; }
      if (!parsed) return [];
      lastParsed = parsed;
      var fields = collectFields(parsed);
      var added = [];
      fields.forEach(function (f) {
        if (seen[f.field]) return;
        seen[f.field] = 1;
        f.page = source.page;
        f.method = source.method;
        added.push(f.field);
      });
      if (!fields.length) return added;
      var list = allFields(fields);
      try { onFields(list, added); } catch (e) { }
      return added;
    }

    function allFields(found) {
      /* 화면에는 항상 FIELDS 순서로, 지금까지 읽힌 값만 */
      return found.slice().sort(function (a, b) { return idxOf(a.field) - idxOf(b.field); });
    }

    var started = Date.now();
    return readPages(file, function (no, text, n, eff) {
      onProgress({ stage: 'text', page: no, pages: n, pct: no / n, eff: eff });
      if (eff >= 12) absorb(text, { page: no, method: 'text' });
    }).then(function (r) {
      textFields = collectFields(lastParsed || { company: {}, fin: { revenue: [], op: [], net: [] }, bs: {}, input: {} });
      var mode = decideMode(r.effs);
      var needOcr = mode === 'ocr';
      var weakText = !needOcr && (textFields.length < 3 || coreCount(textFields) < 2);
      /* 글자층이 거의 없는 쪽만 골라 OCR(혼합 PDF) */
      var ocrPages = [];
      if (needOcr) {
        for (var i = 1; i <= r.readPages; i++) ocrPages.push(i);
      } else if (weakText) {
        r.effs.forEach(function (e, k) { if (e < 20) ocrPages.push(k + 1); });
        if (!ocrPages.length) ocrPages = [1];
      }
      ocrPages = ocrPages.slice(0, MAX_PAGES);

      if (!ocrPages.length) {
        var f1 = collectFields(lastParsed);
        var why1 = sanity(f1, { ocr: false });
        return {
          mode: 'text', pages: r.numPages, readPages: r.readPages, fields: f1,
          reasons: why1, parsed: lastParsed, ocrPages: 0, text: acc.slice(0, 4000),
          seconds: (Date.now() - started) / 1000
        };
      }

      /* ── OCR 경로 ── */
      onMode('ocr');
      onProgress({ stage: 'ocr-prep', page: 1, pages: ocrPages.length, pct: 0 });
      var ocrSeen = {};

      /* 한 번의 OCR 읽기 — 쪽별 결과를 읽는 대로 onFields로 올린다. */
      function ocrPass(pages, opt, emit) {
        var acc2 = '', parsed2 = null;
        return ocrDocument(r.pdf, pages.length, {
          onStage: function (st, no) {
            onProgress({ stage: 'ocr', page: no, pages: pages.length, pct: (no - 1) / pages.length, sub: 0 });
          }
        }, function (no, txt) {
          var pageNo = pages[no - 1];
          acc2 += (acc2 ? '\n' : '') + txt;
          var parsed = null;
          try { parsed = KBP.parse(acc2); } catch (e) { parsed = null; }
          if (parsed) {
            parsed2 = parsed;
            if (emit) {
              var fields = collectFields(parsed).map(function (f) {
                if (!ocrSeen[f.field]) { ocrSeen[f.field] = 1; f.isNew = true; }
                f.page = pageNo; f.method = 'ocr';
                return f;
              });
              try { onFields(fields.slice().sort(function (a, b) { return idxOf(a.field) - idxOf(b.field); }), []); } catch (e) { }
            }
          }
          onProgress({ stage: 'ocr', page: no, pages: pages.length, pct: no / pages.length, sub: 1 });
        }, function (frac, pageNo) {
          onProgress({
            stage: 'ocr', page: pageNo || 1, pages: pages.length,
            pct: ((pageNo || 1) - 1 + frac) / pages.length, sub: frac
          });
        }, opt).then(function () {
          return { parsed: parsed2, fields: collectFields(parsed2), acc: acc2 };
        });
      }

      function score(fields, reasons) {
        return coreCount(fields) * 20 + (fields || []).length * 2 - (reasons || []).length * 10;
      }

      return ocrPass(ocrPages, null, true).then(function (first) {
        var reasons1 = sanity(first.fields.slice(), { ocr: true });
        /* 단위·자릿수가 의심되면(예: 재무상태표 '단위: 천원' 줄을 못 읽음) 한 번 더,
           더 크게(4배) 다른 조판 모드로 읽어 보고 값 점검을 통과하는 쪽을 쓴다. */
        var suspect = reasons1.some(function (r) { return /단위|자릿수|10조|100배/.test(r); });
        if (!suspect) return { read: first, reasons: reasons1, rechecked: false };
        onProgress({ stage: 'ocr-retry', page: 1, pages: Math.min(ocrPages.length, 3), pct: 0 });
        return ocrPass(ocrPages.slice(0, 3), { scale: 4.0, psm: '4' }, false).then(function (second) {
          var reasons2 = sanity(second.fields.slice(), { ocr: true });
          if (score(second.fields, reasons2) > score(first.fields, reasons1)) {
            try {
              onFields(second.fields.map(function (f) {
                f.page = ocrPages[0]; f.method = 'ocr'; return f;
              }).sort(function (a, b) { return idxOf(a.field) - idxOf(b.field); }), []);
            } catch (e) { }
            return { read: second, reasons: reasons2, rechecked: true };
          }
          return { read: first, reasons: reasons1, rechecked: false, bothFailed: reasons2.length > 0 };
        });
      }).then(function (pick) {
        var ocrFields = pick.read.fields;
        /* OCR이 텍스트 레이어보다 적게 읽었으면 텍스트 결과를 남긴다(오탐 방지) */
        var useOcr = coreCount(ocrFields) >= coreCount(textFields);
        var fields = useOcr ? ocrFields : textFields.map(function (f) {
          f.method = 'text'; return f;
        });
        var reasons = useOcr ? pick.reasons.slice() : sanity(fields, { ocr: false });
        var extra = [];
        if (pick.rechecked) extra.push('단위 표기를 다시 읽어 확인했습니다(2차 인식).');
        if (pick.bothFailed) extra.push('두 번 읽어도 단위(천원·백만원)가 확인되지 않았습니다 — 원본과 대조해 주세요.');
        return {
          mode: 'ocr', pages: r.numPages, readPages: r.readPages, fields: fields,
          reasons: reasons.concat(extra),
          parsed: pick.read.parsed || lastParsed, ocrPages: ocrPages.length, usedText: !useOcr,
          rechecked: !!pick.rechecked,
          text: (useOcr ? pick.read.acc : acc).slice(0, 4000),
          seconds: (Date.now() - started) / 1000
        };
      });
    }).then(function (res) {
      res.notice = res.mode === 'ocr' ? OCR_NOTICE : '';
      res.eta = res.mode === 'ocr' ? OCR_ETA : '';
      res.isEmpty = coreCount(res.fields || []) === 0;
      res.truncated = res.pages > res.readPages ? res.pages : 0;   // 20쪽 상한에서 잘린 경우 전체 쪽수
      return res;
    }).catch(function (e) {
      throw (e && e.kind) ? e : classifyError(e);
    });
  }

  function idxOf(field) {
    for (var i = 0; i < FIELDS.length; i++) if (FIELDS[i].field === field) return i;
    return 99;
  }

  return {
    MAX_MB: MAX_MB, MAX_PAGES: MAX_PAGES, OCR_NOTICE: OCR_NOTICE, OCR_ETA: OCR_ETA,
    FIELDS: FIELDS, CORE: CORE,
    collectFields: collectFields, coreCount: coreCount, decideMode: decideMode,
    ocrFixText: ocrFixText, sanity: sanity, validateFile: validateFile,
    classifyError: classifyError, analyze: analyze, fmtSec: fmtSec,
    _grayBinarize: grayBinarize
  };
});
