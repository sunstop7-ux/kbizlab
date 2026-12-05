/* ============================================================================
 * KbizLab 5대 인증 자가진단 · 파일/텍스트 추출 (parse.js)
 *  - 모든 처리는 브라우저 안에서만. 파일을 어디로도 보내지 않는다.
 *  - 원칙: 확실히 읽은 값만 채운다. 애매하면 비워 두고 '확인 필요'로 표시한다.
 *  - 추출 결과는 반드시 '확인' 표를 거친다(app.js).
 * ========================================================================== */
(function (root) {
  'use strict';

  var UNITS = [['억원', 1e8], ['억', 1e8], ['천만원', 1e7], ['천만', 1e7], ['백만원', 1e6], ['백만', 1e6],
               ['만원', 1e4], ['천원', 1e3], ['원', 1]];

  function norm(t) {
    return String(t || '')
      .replace(/\u00a0/g, ' ')
      .replace(/[ \t]+/g, ' ')
      .replace(/\r/g, '');
  }
  function despace(t) { return String(t || '').replace(/\s+/g, ''); }

  /* "1,234백만원" / "12.3억" / "1억 2천만원" / "1,200" → {value, unit, confident}
   * 여러 단위가 붙은 표기는 합산한다(1억+2천만원=1억2천만원). */
  function parseMoney(raw) {
    if (raw === null || raw === undefined) return null;
    var s = String(raw).replace(/\s/g, '');
    var re = /(-?\d[\d,]*(?:\.\d+)?)(억원|억|천만원|천만|백만원|백만|만원|천원|원)?/g;
    var m, total = 0, any = false, lastUnit = null, first = null;
    while ((m = re.exec(s)) !== null) {
      var n = Number(m[1].replace(/,/g, ''));
      if (!isFinite(n)) continue;
      var mult = 1;
      if (m[2]) { for (var i = 0; i < UNITS.length; i++) if (UNITS[i][0] === m[2]) mult = UNITS[i][1]; }
      total += n * mult; any = true;
      if (m[2]) lastUnit = m[2];
      if (first === null) first = m[1];
      if (re.lastIndex === m.index) re.lastIndex++;
    }
    if (!any) return null;
    return { value: Math.round(total), unit: lastUnit, confident: !!lastUnit, raw: String(raw).trim(), first: first };
  }

  function dateFrom(y, mo, d) {
    var mm = String(mo).padStart(2, '0'), dd = String(d).padStart(2, '0');
    return y + '-' + mm + '-' + dd;
  }

  /* ── 업종 키 판정 (벤처 연구개발비 비율표 키) ───────────────────── */
  function guessIndustry(text) {
    var t = despace(text);
    var rules = [
      ['sw', ['소프트웨어', '프로그래밍', '시스템통합', '정보서비스', '응용소프트웨어', '컴퓨터프로그래밍', '정보통신업', '데이터베이스']],
      ['pharma', ['의약품', '의약', '바이오', '생명공학']],
      ['medical', ['의료용', '정밀기기', '광학기기', '측정기기', '시계']],
      ['electric', ['반도체', '전자부품', '전기장비', '전자제품', '디스플레이']],
      ['computer', ['컴퓨터', '주변장치', '사무용기계']],
      ['machinery', ['기계', '장비제조', '통신업', '금속가공']],
      ['manufacturing', ['제조업', '제조', '가공', '생산']],
      ['other', ['도매', '소매', '건설', '숙박', '음식', '서비스', '운수', '창고']]
    ];
    for (var i = 0; i < rules.length; i++) {
      for (var j = 0; j < rules[i][1].length; j++) if (t.indexOf(rules[i][1][j]) >= 0) return rules[i][0];
    }
    return null;
  }

  /* ── 사업자등록증 텍스트 ────────────────────────────────────────── */
  function fromBizLicense(text) {
    var fields = [], warn = [];
    var raw = norm(text), d = despace(raw);

    var biz = d.match(/(\d{3}-\d{2}-\d{5})/) || d.match(/(\d{10})/);
    if (biz) {
      var no = biz[1].indexOf('-') > 0 ? biz[1] : biz[1].replace(/(\d{3})(\d{2})(\d{5})/, '$1-$2-$3');
      fields.push({ field: 'bizNo', label: '사업자등록번호', value: no, source: '사업자등록증', confidence: 'high' });
    }

    var od = d.match(/개업연월일[:：]?(\d{4})[년.\-\/](\d{1,2})[월.\-\/](\d{1,2})/) ||
             d.match(/개업일?[:：]?(\d{4})[년.\-\/](\d{1,2})[월.\-\/](\d{1,2})/) ||
             d.match(/사업개시일[:：]?(\d{4})[년.\-\/](\d{1,2})[월.\-\/](\d{1,2})/);
    if (od) fields.push({ field: 'openDate', label: '개업일', value: dateFrom(od[1], od[2], od[3]), source: '사업자등록증', confidence: 'high' });

    var isCorp = /법인명|법인\(단체\)|법인등록번호/.test(d);
    var isPerson = /성명/.test(d) && !isCorp;
    if (isCorp) fields.push({ field: 'entityType', label: '법인 구분', value: '법인', source: '사업자등록증', confidence: 'high' });
    else if (isPerson) fields.push({ field: 'entityType', label: '법인 구분', value: '개인', source: '사업자등록증', confidence: 'medium', note: '「성명」 항목만 있어 개인사업자로 읽었습니다. 확인해 주세요.' });
    else warn.push('법인/개인 구분을 찾지 못했습니다.');

    // 상호·법인명은 PDF에서 줄이 갈라지는 경우가 많아 공백을 지운 문자열에서 자른다.
    var nameM = d.match(/법인명\(단체명\)(.{2,40}?)(?=대표자|개업연월일|사업장|업태|종목|발급사유|$)/) ||
                d.match(/법인명(.{2,40}?)(?=대표자|개업연월일|사업장|업태|종목|발급사유|$)/) ||
                d.match(/상호(.{2,40}?)(?=대표자|개업연월일|사업장|업태|종목|$)/);
    if (nameM) {
      var nm = nameM[1].trim();
      if (nm.length >= 2) fields.push({ field: 'companyName', label: '상호(법인명)', value: nm, source: '사업자등록증', confidence: 'medium', note: '사업자등록증에서 줄바꿈 없이 읽어 띄어쓰기가 빠졌을 수 있습니다.' });
    }

    var up = raw.match(/업\s*태\s*[:：]?\s*([^\n]{1,60}?)(?=종\s*목|$)/m);
    var jong = raw.match(/종\s*목\s*[:：]?\s*([^\n]{1,80})/);
    var indText = (up ? up[1] : '') + ' ' + (jong ? jong[1] : '');
    if (indText.trim()) {
      fields.push({ field: 'industryText', label: '업태·종목', value: indText.trim(), source: '사업자등록증', confidence: 'medium' });
      var ik = guessIndustry(indText);
      if (ik) fields.push({ field: 'industry', label: '업종(분류)', value: ik, source: '사업자등록증(업태·종목)', confidence: 'medium', note: '업태·종목 글자로 분류했습니다. 실제 업종코드와 다를 수 있습니다.' });
    } else warn.push('업태·종목을 찾지 못했습니다.');

    // 제외 업종 신호
    if (/도박|사행|유흥|주점|담배|주류|숙박/.test(d)) warn.push('제외 업종에 해당할 수 있는 단어가 보입니다(도박·유흥·주점·담배·주류·숙박). 직접 확인해 주세요.');

    return { fields: fields, warnings: warn };
  }

  /* ── 재무제표 표 데이터 ────────────────────────────────────────── */
  var FIN_LABELS = [
    { field: 'revenue', label: '매출액', names: ['매출액', '영업수익', '수익(매출액)', '매출수익'] },
    { field: 'operatingProfit', label: '영업이익', names: ['영업이익', '영업손익'] },
    { field: 'assets', label: '자산총계', names: ['자산총계', '자산합계', '자산 총계'] },
    { field: 'liabilities', label: '부채총계', names: ['부채총계', '부채합계', '부채 총계'] },
    { field: 'equity', label: '자본총계', names: ['자본총계', '자본합계', '자본 총계'] },
    { field: 'capital', label: '자본금', names: ['자본금'] },
    { field: 'rndCost', label: '연구개발비', names: ['연구개발비', '경상개발비', '연구비'] }
  ];

  function toNum(v) {
    if (typeof v === 'number') return isFinite(v) ? v : null;
    if (typeof v !== 'string') return null;
    var s = v.trim().replace(/[,\s원]/g, '').replace(/^\((.+)\)$/, '-$1');
    if (!/^-?\d+(\.\d+)?$/.test(s)) return null;
    return Number(s);
  }

  function fromFinancialSheet(rows, sheetName, unitMult, unitNote) {
    var fields = [], used = {};
    for (var r = 0; r < rows.length; r++) {
      var row = rows[r] || [];
      for (var c = 0; c < row.length; c++) {
        var cell = row[c];
        if (typeof cell !== 'string') continue;
        var key = despace(cell);
        for (var k = 0; k < FIN_LABELS.length; k++) {
          var spec = FIN_LABELS[k];
          if (used[spec.field]) continue;
          var hit = spec.names.some(function (n) {
            var nn = despace(n);
            if (key === nn) return true;
            // '자산총계(주석)' 처럼 괄호·별표 주석이 붙은 경우만 허용 ('매출채권' 같은 다른 과목 오인 금지)
            return key.indexOf(nn) === 0 && /^[\(\[\*·]/.test(key.slice(nn.length));
          });
          if (!hit) continue;
          // 오른쪽으로 숫자 찾기
          var found = null, col = -1;
          for (var cc = c + 1; cc < row.length; cc++) {
            var n = toNum(row[cc]);
            if (n !== null) { found = n; col = cc; break; }
          }
          // 없으면 아래 칸
          if (found === null) {
            for (var rr = r + 1; rr < Math.min(rows.length, r + 4); rr++) {
              var n2 = toNum((rows[rr] || [])[cc === -1 ? c : cc]);
              if (n2 !== null) { found = n2; col = cc === -1 ? c : cc; break; }
            }
          }
          if (found === null) continue;
          used[spec.field] = true;
          fields.push({
            field: spec.field, label: spec.label,
            value: Math.round(found * unitMult),
            source: sheetName + ' · ' + String(cell).trim(),
            confidence: unitNote ? 'high' : 'medium',
            note: (unitNote ? '단위: ' + unitNote : '단위 표기가 없어 원(₩)으로 읽었습니다. 확인해 주세요.'),
            rawValue: found
          });
        }
      }
    }
    return fields;
  }

  function fromWorkbook(wb) {
    var fields = [], warn = [], sheetLog = [];
    var unitNote = null;
    wb.SheetNames.forEach(function (sn) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      sheetLog.push(sn + '(' + rows.length + '행)');
      if (!unitNote) {
        for (var i = 0; i < rows.length && !unitNote; i++) {
          for (var j = 0; j < (rows[i] || []).length; j++) {
            var cell = rows[i][j];
            if (typeof cell === 'string') {
              var m = cell.match(/단위\s*[:：]?\s*(억원|백만원|천원|만원|원)/);
              if (m) { unitNote = m[1]; break; }
            }
          }
        }
      }
    });
    var mult = 1;
    if (unitNote) { for (var u = 0; u < UNITS.length; u++) if (UNITS[u][0] === unitNote) mult = UNITS[u][1]; }
    wb.SheetNames.forEach(function (sn) {
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: null });
      var f = fromFinancialSheet(rows, sn, mult, unitNote);
      f.forEach(function (x) { if (!fields.some(function (y) { return y.field === x.field; })) fields.push(x); });
    });
    if (!fields.length) warn.push('매출액·자산총계 같은 표준 계정과목을 찾지 못했습니다. 「직접 입력」으로 채워 주세요.');
    return { fields: fields, warnings: warn, sheets: sheetLog, unit: unitNote };
  }

  /* ── 재무제표 PDF 텍스트 ───────────────────────────────────────── */
  function fromFinancialText(text) {
    var raw = norm(text), fields = [], warn = [], used = {};
    var unitNote = null;
    var um = despace(raw).match(/단위[:：]?(억원|백만원|천만원|천원|만원|원)/);
    if (um) unitNote = um[1];
    var mult = 1;
    if (unitNote) { for (var u = 0; u < UNITS.length; u++) if (UNITS[u][0] === unitNote) mult = UNITS[u][1]; }

    // PDF는 글자마다 공백이 끼는 경우가 많다("자 산 총 계 900,000").
    // 공백을 지운 줄과 원래 줄을 함께 보며, 라벨 바로 뒤에 숫자가 오는 경우만 인정한다.
    var lines = raw.split('\n');
    for (var li = 0; li < lines.length; li++) {
      var line = lines[li];
      var compact = despace(line);
      if (!compact) continue;
      for (var k = 0; k < FIN_LABELS.length; k++) {
        var spec = FIN_LABELS[k];
        if (used[spec.field]) continue;
        for (var ni = 0; ni < spec.names.length; ni++) {
          var nn = despace(spec.names[ni]);
          if (compact.indexOf(nn) !== 0) continue;
          var rest = compact.slice(nn.length);
          var m = rest.match(/^\(?-?\d{1,3}(?:,\d{3})+(?:\.\d+)?\)?/) || rest.match(/^\(?-?\d{3,}(?:\.\d+)?\)?/);
          var gotLine = line;
          if (!m && li + 1 < lines.length) {          // 라벨과 숫자가 줄로 나뉜 경우
            var nxt = lines[li + 1];
            var mn = despace(nxt).match(/^\(?-?\d{1,3}(?:,\d{3})+(?:\.\d+)?\)?/) || despace(nxt).match(/^\(?-?\d{3,}(?:\.\d+)?\)?/);
            if (mn) { m = mn; gotLine = nxt; }
          }
          if (!m) continue;
          var n = toNum(m[0]);
          if (n === null) continue;
          used[spec.field] = 1;
          fields.push({ field: spec.field, label: spec.label, value: Math.round(n * mult),
            source: 'PDF · ' + spec.label,
            confidence: unitNote ? 'medium' : 'low',
            note: (unitNote ? '단위: ' + unitNote : '단위를 확인하지 못했습니다. 숫자를 꼭 확인해 주세요.') });
          break;
        }
      }
    }
    if (!fields.length) warn.push('PDF에서 계정과목을 찾지 못했습니다(스캔 이미지 PDF일 수 있습니다). 엑셀·CSV 또는 직접 입력을 이용해 주세요.');
    return { fields: fields, warnings: warn, unit: unitNote };
  }

  /* ── 크레탑360 결과 텍스트 ─────────────────────────────────────── */
  function fromCretop(text) {
    var raw = norm(text), fields = [], warn = [], seen = {};
    function put(field, label, value, conf, note) {
      if (seen[field]) return;
      seen[field] = 1;
      fields.push({ field: field, label: label, value: value, source: '크레탑360 텍스트', confidence: conf || 'medium', note: note || '' });
    }
    function money(label, field) {
      // 라벨 뒤 한 줄 전체를 잘라 parseMoney에 넘긴다("1억 2천만원" 합산용)
      var re = new RegExp(label + '\\s*[:：]?\\s*([^\\n]{1,30})');
      var m = raw.match(re);
      if (!m) return;
      var pm = parseMoney(m[1]);
      if (!pm) return;
      if (!pm.unit) {
        // 단위 없는 숫자: 다섯 자리 이하면 억원/백만원 어느 쪽인지 알 수 없으므로 비워 둔다
        var digits = String(pm.first || '').replace(/[,\-]/g, '').length;
        if (digits <= 5) {
          warn.push(label + ' 값 "' + String(pm.first || '') + '"에 단위가 없어 비워 두었습니다(억원/백만원 확인 필요).');
          return;
        }
        put(field, label, pm.value, 'low', '단위 표기 없음 — 원(₩)으로 읽었습니다. 확인해 주세요.');
      } else {
        put(field, label, pm.value, 'high', '단위: ' + pm.unit);
      }
    }

    var cn = raw.match(/(?:회사명|기업명|법인명)\s*[:：]?\s*([^\n]{2,40})/);
    if (cn) put('companyName', '회사명', cn[1].trim(), 'medium');

    var bn = raw.match(/(\d{3}-\d{2}-\d{5})/);
    if (bn) put('bizNo', '사업자등록번호', bn[1], 'high');

    var gr = raw.match(/(?:신용등급|신용평가등급|등급)\s*[:：]?\s*([A-D]{1,3}[+\-]?0?|\d{1,2}등급)/);
    if (gr) put('creditGradeText', '신용등급', gr[1], 'medium');

    var sc = raw.match(/(?:종합평점|종합점수|크레탑점수|평점)\s*[:：]?\s*(\d{1,3}(?:\.\d+)?)\s*(?:점|\/\s*100)?/);
    if (sc) put('cretopScore', '크레탑 종합평점', Number(sc[1]), 'medium');

    money('매출액', 'revenue');
    money('영업이익', 'operatingProfit');
    money('자산총계', 'assets');
    money('부채총계', 'liabilities');
    money('자본총계', 'equity');
    money('연구개발비', 'rndCost');

    var dr = raw.match(/부채비율\s*[:：]?\s*([\d,]+(?:\.\d+)?)\s*%/);
    if (dr) put('debtRatioText', '부채비율', Number(dr[1].replace(/,/g, '')), 'high');

    var em = raw.match(/(?:종업원\s*수|상시근로자\s*수|임직원\s*수)\s*[:：]?\s*(\d{1,5})\s*명/);
    if (em) put('employees', '상시근로자 수', Number(em[1]), 'medium');

    var ag = raw.match(/업력\s*[:：]?\s*(\d{1,2})\s*년/);
    if (ag) put('ageText', '업력', Number(ag[1]), 'medium');

    var ind = raw.match(/(?:업종|주요업종)\s*[:：]?\s*([^\n]{2,40})/);
    if (ind) {
      put('industryText', '업종', ind[1].trim(), 'medium');
      var ik = guessIndustry(ind[1]);
      if (ik) put('industry', '업종(분류)', ik, 'medium', '업종 글자로 분류했습니다.');
    }

    if (!fields.length) warn.push('붙여넣은 글에서 점수·재무 지표를 찾지 못했습니다. 크레탑360 화면의 「재무요약」 표를 그대로 복사해 보세요.');
    return { fields: fields, warnings: warn };
  }

  /* ── PDF 텍스트 추출 (pdf.js) ──────────────────────────────────── */
  function pdfText(file, onProgress) {
    return new Promise(function (resolve, reject) {
      if (!root.pdfjsLib) { reject(new Error('PDF 모듈을 불러오지 못했습니다')); return; }
      var fr = new FileReader();
      fr.onload = function () {
        var task = root.pdfjsLib.getDocument({ data: new Uint8Array(fr.result), isEvalSupported: false });
        task.promise.then(function (pdf) {
          var pages = [];
          var chain = Promise.resolve();
          for (var p = 1; p <= pdf.numPages; p++) {
            (function (pageNo) {
              chain = chain.then(function () {
                return pdf.getPage(pageNo).then(function (page) {
                  return page.getTextContent().then(function (tc) {
                    var lines = [], lastY = null, buf = [];
                    tc.items.forEach(function (it) {
                      var y = it.transform[5];
                      if (lastY !== null && Math.abs(y - lastY) > 2) { lines.push(buf.join(' ')); buf = []; }
                      buf.push(it.str);
                      lastY = y;
                    });
                    if (buf.length) lines.push(buf.join(' '));
                    pages.push(lines.join('\n'));
                    if (onProgress) onProgress(pageNo, pdf.numPages);
                  });
                });
              });
            })(p);
          }
          return chain.then(function () { resolve(pages.join('\n\f\n')); });
        }).catch(reject);
      };
      fr.onerror = function () { reject(new Error('파일을 읽지 못했습니다')); };
      fr.readAsArrayBuffer(file);
    });
  }

  /* ── 이미지 OCR (tesseract.js, CDN) ───────────────────────────── */
  function imageText(file, onProgress) {
    return new Promise(function (resolve, reject) {
      function run() {
        if (!root.Tesseract) { reject(new Error('OCR 모듈을 불러오지 못했습니다')); return; }
        root.Tesseract.recognize(file, 'kor+eng', {
          logger: function (m) { if (onProgress && m.status === 'recognizing text') onProgress(m.progress); }
        }).then(function (r) { resolve(r.data.text || ''); }).catch(reject);
      }
      if (root.Tesseract) { run(); return; }
      var s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
      s.onload = run;
      s.onerror = function () { reject(new Error('OCR 모듈(CDN)을 불러오지 못했습니다. 인터넷 연결을 확인하거나 직접 입력해 주세요.')); };
      document.head.appendChild(s);
    });
  }

  /* ── 파일 한 개 → 추출 결과 ───────────────────────────────────── */
  function extract(file, onProgress) {
    var name = file.name || '';
    var ext = (name.split('.').pop() || '').toLowerCase();
    var src = '파일: ' + name;

    if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
      return new Promise(function (resolve, reject) {
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var wb = XLSX.read(fr.result, { type: 'array' });
            var r = fromWorkbook(wb);
            r.kind = 'financial'; r.sourceLabel = src; r.preview = r.sheets.join(', ');
            resolve(r);
          } catch (e) { reject(e); }
        };
        fr.onerror = function () { reject(new Error('파일을 읽지 못했습니다')); };
        fr.readAsArrayBuffer(file);
      });
    }

    if (ext === 'pdf') {
      return pdfText(file, function (p, n) { if (onProgress) onProgress(p / n); }).then(function (text) {
        var fin = fromFinancialText(text);
        var biz = fromBizLicense(text);
        var looksBiz = /사업자등록증|등록번호/.test(despace(text));
        var looksFin = /재무상태표|손익계산서|매출액/.test(despace(text));
        if (looksFin && fin.fields.length >= 2) {
          return { kind: 'financial', sourceLabel: src, fields: fin.fields, warnings: fin.warnings, textPreview: text.slice(0, 600) };
        }
        if (looksBiz || biz.fields.length) {
          return { kind: 'biz', sourceLabel: src, fields: biz.fields, warnings: biz.warnings, textPreview: text.slice(0, 600) };
        }
        return { kind: 'financial', sourceLabel: src, fields: fin.fields, warnings: fin.warnings.concat(biz.warnings), textPreview: text.slice(0, 600) };
      });
    }

    if (['png', 'jpg', 'jpeg', 'webp', 'bmp', 'gif', 'heic'].indexOf(ext) >= 0) {
      return imageText(file, onProgress).then(function (text) {
        var biz = fromBizLicense(text);
        return { kind: 'biz', sourceLabel: src + ' (이미지 OCR)', fields: biz.fields, warnings: biz.warnings.concat(['이미지 인식(OCR) 결과는 오탈자가 생길 수 있습니다. 표에서 반드시 확인해 주세요.']), textPreview: text.slice(0, 600), ocr: true };
      });
    }

    return Promise.reject(new Error('지원하지 않는 파일 형식입니다: .' + ext));
  }

  root.KB_PARSE = {
    extract: extract, fromBizLicense: fromBizLicense, fromFinancialText: fromFinancialText,
    fromCretop: fromCretop, pdfText: pdfText, parseMoney: parseMoney, guessIndustry: guessIndustry,
    norm: norm, despace: despace
  };
})(typeof window !== 'undefined' ? window : globalThis);
