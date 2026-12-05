/* ============================================================================
 * KbizLab 기업 통합진단 · 화면 (app.js)
 *  흐름: ① 입력(4경로) → ② 추출값 확인 → ③ 결과(① 인증 / ② 주식평가 / ③ 승계 / ④ 매뉴얼·서류·초안)
 *  · 파일 처리 parse.js · 재무 3개년 finstatement.js · 인증 판정 engine.js(기준 criteria.js)
 *  · 주식평가 valuation.js · 세액 succession.js(cretop360 engine 재사용) · 공식 배점 official.js
 * ========================================================================== */
(function () {
  'use strict';

  var C = window.KBIZ_CRITERIA;
  var E = window.KBIZ_ENGINE;
  var P = window.KB_PARSE;
  var V = window.KB_VALUATION;
  var S = window.KB_SUCCESSION;
  var F = window.KB_FINSTMT;
  var D = window.KB_DOCS;
  var OU = window.KB_OFFICIAL_UI;

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var state = { extracted: [], form: null, out: null, profitManual: false, docType: 'rd' };
  var formEl = null;

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function won(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return '—';
    var n = Number(v);
    if (Math.abs(n) >= 1e8) {
      var e = n / 1e8;
      return (Math.abs(e) >= 100 ? Math.round(e) : Math.round(e * 10) / 10).toLocaleString('ko-KR') + '억원';
    }
    if (Math.abs(n) >= 1e4) return Math.round(n / 1e4).toLocaleString('ko-KR') + '만원';
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }
  function eok(v) { return S.eok(v); }
  function pct(a, b) { return (!a || !b) ? '—' : (a / b * 100).toFixed(1) + '%'; }
  function num(v) { return (v === null || v === undefined || v === '') ? null : Number(v); }
  function manualHref(cert) {
    var md = (cert.manual && cert.manual.md) || '';
    return 'manual/' + md.replace(/\.md$/, '.html');
  }

  /* ── 화면 전환 ─────────────────────────────────────────── */
  function show(id) {
    ['screen-input', 'screen-confirm', 'screen-result'].forEach(function (s) {
      var el = $('#' + s);
      if (el) el.classList.toggle('hidden', s !== id);
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function moveForm(slot) {
    if (!formEl) return;
    formEl.hidden = false;
    $('#' + slot).appendChild(formEl);
  }

  /* ── 입력 수집 ─────────────────────────────────────────── */
  function gather() {
    var o = {};
    $$('input, select', formEl).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') o[el.name] = el.checked;
      else if (el.type === 'number') o[el.name] = el.value === '' ? null : Number(el.value);
      else o[el.name] = el.value ? el.value : null;
    });
    o.researchOrg = (o.labKind === 'institute' || o.labKind === 'dept');
    o.labSpaceOwn = o.labSpaceMode !== 'none';
    o.labSpaceDoor = o.labSpaceMode === 'ceiling' || o.labSpaceMode === '2m';
    if (!o.industry) o.industry = 'other';
    if (!state.profitManual && o.opIncome != null) o.profitOk = o.opIncome > 0;
    o._now = new Date().toISOString().slice(0, 10);
    return o;
  }

  function setFields(fields) {
    var touched = [];
    fields.forEach(function (f) {
      var el = formEl.querySelector('[name="' + f.field + '"]');
      if (!el) return;
      if (el.tagName === 'SELECT') {
        var ok = $$('option', el).some(function (op) { return op.value === String(f.value); });
        if (!ok) return;
        el.value = String(f.value);
      } else if (el.type === 'checkbox') {
        el.checked = f.value === true || f.value === 'true';
      } else {
        el.value = f.value;
      }
      el.classList.add('is-filled');
      touched.push(el);
      if (el.closest('.f.money')) updateConv(el);
    });
    return touched;
  }

  function updateConv(el) {
    var wrap = el.closest('.f.money');
    if (!wrap) return;
    var conv = wrap.querySelector('.conv');
    var n = Number(el.value);
    if (!el.value || !isFinite(n)) { if (conv) conv.textContent = ''; return; }
    if (conv) conv.textContent = won(n);
  }

  /* ── 탭 ───────────────────────────────────────────────── */
  function bindTabs() {
    $$('#screen-input .tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('#screen-input .tab').forEach(function (x) {
          x.classList.toggle('is-on', x === t);
          x.setAttribute('aria-selected', x === t ? 'true' : 'false');
        });
        $$('#screen-input .pane').forEach(function (p) { p.classList.toggle('is-on', p.dataset.pane === t.dataset.tab); });
      });
    });
    $$('.result-tabs .tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('.result-tabs .tab').forEach(function (x) { x.classList.toggle('is-on', x === t); });
        $$('.rpane').forEach(function (p) { p.classList.toggle('is-on', p.dataset.rpane === t.dataset.rtab); });
        window.scrollTo({ top: $('.result-tabs').offsetTop - 60, behavior: 'smooth' });
      });
    });
  }

  /* ── 업로드 ───────────────────────────────────────────── */
  function bindDrop(dropId, inputId, outId, progId) {
    var drop = $('#' + dropId), input = $('#' + inputId), out = $('#' + outId), prog = $('#' + progId);
    drop.addEventListener('click', function () { input.click(); });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('is-over');
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', function () { if (input.files[0]) handleFile(input.files[0]); });

    function setProg(p, label) {
      prog.classList.remove('hidden');
      prog.querySelector('.bar').style.width = Math.round(p * 100) + '%';
      prog.querySelector('span').textContent = label || ('읽는 중… ' + Math.round(p * 100) + '%');
    }

    function handleFile(file) {
      out.innerHTML = '';
      setProg(0.05, '파일 읽는 중…');
      if (outId === 'outFin') return handleFinancial(file);
      P.extract(file, function (p) { setProg(Math.max(0.05, p)); })
        .then(function (r) {
          setProg(1, '완료');
          setTimeout(function () { prog.classList.add('hidden'); }, 500);
          renderExtract(r, out);
        })
        .catch(function (err) {
          prog.classList.add('hidden');
          out.innerHTML = '<div class="ex-warn"><b>파일을 읽지 못했습니다.</b> ' + esc(err.message || err) +
            '<br>이미지 인식(OCR)은 인터넷 연결이 필요합니다. <b>「직접 입력」</b>으로 진행하셔도 진단 결과는 같습니다.</div>';
        });
    }

    /* 재무제표: 3개년을 읽는다(parse.js는 1개년만 읽으므로 finstatement.js 사용) */
    function handleFinancial(file) {
      var ext = (file.name.split('.').pop() || '').toLowerCase();
      if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
        var fr = new FileReader();
        fr.onload = function () {
          try {
            var wb = XLSX.read(fr.result, { type: 'array' });
            var rows = [];
            wb.SheetNames.forEach(function (sn) {
              var grid = XLSX.utils.sheet_to_json(wb.Sheets[sn], { header: 1, raw: true, defval: '' });
              rows = rows.concat(grid);
            });
            var r = F.parseRows(rows);
            r.sourceLabel = file.name; r.kind = 'financial';
            setProg(1, '완료'); setTimeout(function () { prog.classList.add('hidden'); }, 400);
            renderFinExtract(r, out);
          } catch (e) {
            prog.classList.add('hidden');
            out.innerHTML = '<div class="ex-warn"><b>엑셀을 읽지 못했습니다.</b> ' + esc(e.message || e) + '</div>';
          }
        };
        fr.readAsArrayBuffer(file);
        return;
      }
      if (ext === 'pdf') {
        P.pdfText(file, function (p) { setProg(Math.max(0.05, p)); }).then(function (text) {
          var r = F.parseText(text);
          r.sourceLabel = file.name; r.kind = 'financial';
          setProg(1, '완료'); setTimeout(function () { prog.classList.add('hidden'); }, 400);
          renderFinExtract(r, out);
        }).catch(function (err) {
          prog.classList.add('hidden');
          out.innerHTML = '<div class="ex-warn"><b>PDF를 읽지 못했습니다.</b> ' + esc(err.message || err) + '</div>';
        });
        return;
      }
      prog.classList.add('hidden');
      out.innerHTML = '<div class="ex-warn">지원하지 않는 형식입니다. XLSX·XLS·CSV·PDF를 올려 주세요.</div>';
    }
  }

  function renderExtract(r, out) {
    var html = '<div class="ex-head">📎 ' + esc(r.sourceLabel) + '</div>';
    if (r.warnings && r.warnings.length) html += r.warnings.map(function (w) { return '<div class="ex-warn">⚠ ' + esc(w) + '</div>'; }).join('');
    if (r.fields && r.fields.length) {
      html += '<div class="tbl-wrap"><table><thead><tr><th>항목</th><th>읽은 값</th><th>출처</th><th>신뢰도</th></tr></thead><tbody>';
      r.fields.forEach(function (f) {
        var val = f.value;
        if (typeof val === 'number' && /revenue|assets|liabilities|equity|capital|rndCost|opIncome|operatingProfit|investedAmount|jobinvPaidAmount/.test(f.field)) val = won(val);
        html += '<tr><td>' + esc(f.label) + '</td><td><b>' + esc(val) + '</b>' +
          (f.note ? '<div class="basis">' + esc(f.note) + '</div>' : '') + '</td><td class="basis">' + esc(f.source) + '</td>' +
          '<td><span class="conf-badge conf-' + f.confidence + '">' + ({ high: '확실', medium: '확인', low: '주의' }[f.confidence] || '-') + '</span></td></tr>';
      });
      html += '</tbody></table></div><div class="actions"><button class="btn primary" data-apply="1">이 값으로 폼 채우고 확인하기 →</button></div>';
    } else {
      html += '<div class="ex-warn">이 파일에서는 채울 값을 찾지 못했습니다. 값을 추정해 넣지 않습니다. 「직접 입력」을 이용해 주세요.</div>';
    }
    out.innerHTML = html;
    var btn = out.querySelector('[data-apply]');
    if (btn) btn.addEventListener('click', function () {
      var touched = setFields(r.fields);
      state.extracted = r.fields.slice();
      renderConfirmTable();
      moveForm('formSlotConfirm');
      show('screen-confirm');
      if (touched[0]) setTimeout(function () { touched[0].focus(); }, 350);
    });
  }

  /* 재무 3개년 추출 결과 — 확인 후 폼에 반영 */
  function renderFinExtract(r, out) {
    var labels = r.yearLabels || ['당기', '전기', '전전기'];
    var rowsMeta = [
      ['revenue', '매출액'], ['opIncome', '영업이익'], ['netIncome', '당기순이익'],
      ['assets', '자산총계'], ['liabilities', '부채총계'], ['equity', '자본총계'],
      ['capital', '자본금'], ['rndCost', '연구개발비'], ['land', '토지'], ['building', '건물']
    ];
    var any = rowsMeta.some(function (m) { return r.fields[m[0]].some(function (v) { return v !== null; }); });
    var html = '<div class="ex-head">📊 ' + esc(r.sourceLabel) + ' <span class="muted">· 단위 ' + esc(r.unit || '원') + '</span></div>';
    if (r.warnings && r.warnings.length) html += r.warnings.map(function (w) { return '<div class="ex-warn">⚠ ' + esc(w) + '</div>'; }).join('');
    if (any) {
      html += '<div class="tbl-wrap"><table><thead><tr><th>계정</th><th class="num">' + esc(labels[0]) + '</th><th class="num">' + esc(labels[1]) + '</th><th class="num">' + esc(labels[2]) + '</th></tr></thead><tbody>';
      rowsMeta.forEach(function (m) {
        var v = r.fields[m[0]];
        if (!v || v.every(function (x) { return x === null; })) return;
        html += '<tr><td><b>' + m[1] + '</b></td>' + v.map(function (x) { return '<td class="num">' + (x === null ? '—' : Number(x).toLocaleString('ko-KR')) + '</td>'; }).join('') + '</tr>';
      });
      html += '</tbody></table></div>';
      html += '<div class="ex-warn" style="background:#F5F7FA;border-color:#E4E7EC;color:#4A5568">금액은 <b>원</b>으로 환산했습니다. 표에서 열 순서(당기·전기·전전기)를 확인해 주세요.</div>';
      html += '<div class="actions"><button class="btn primary" data-applyfin="1">이 값으로 폼 채우고 확인하기 →</button></div>';
    } else {
      html += '<div class="ex-warn">재무제표에서 계정과목을 찾지 못했습니다. 스캔 PDF는 인식이 어렵습니다. 엑셀·CSV 또는 직접 입력을 이용해 주세요.</div>';
    }
    out.innerHTML = html;
    var btn = out.querySelector('[data-applyfin]');
    if (btn) btn.addEventListener('click', function () {
      var f = r.fields, fields = [];
      function put(field, label, v, conf) { if (v !== null && v !== undefined) fields.push({ field: field, label: label, value: v, source: '재무제표 · ' + esc(labels[0]), confidence: conf || 'medium' }); }
      put('revenue', '매출액', f.revenue[0]);
      put('opIncome', '영업이익', f.opIncome[0]);
      put('assets', '자산총계', f.assets[0]);
      put('liabilities', '부채총계', f.liabilities[0]);
      put('equity', '자본총계', f.equity[0]);
      put('capital', '자본금', f.capital[0]);
      put('rndCost', '연구개발비', f.rndCost[0]);
      var re = F.realEstateBook(f);
      if (re !== null) fields.push({ field: 'realEstateBook', label: '부동산(토지+건물) 장부가', value: re, source: '재무제표(당기)', confidence: 'medium' });
      put('netIncome0', '당기순이익(당기)', f.netIncome[0]);
      put('netIncome1', '당기순이익(전기)', f.netIncome[1]);
      put('netIncome2', '당기순이익(전전기)', f.netIncome[2]);
      var touched = setFields(fields);
      state.extracted = state.extracted.concat(fields);
      renderConfirmTable();
      moveForm('formSlotConfirm');
      show('screen-confirm');
      if (touched[0]) setTimeout(function () { touched[0].focus(); }, 350);
    });
  }

  /* ── 확인 표 ──────────────────────────────────────────── */
  function renderConfirmTable() {
    var host = $('#extractTable');
    if (!state.extracted.length) { host.innerHTML = ''; return; }
    var html = '<div class="ex-head">파일에서 읽은 값 <span class="muted">— 틀린 값은 아래 폼에서 고치세요</span></div>' +
      '<div class="tbl-wrap"><table><thead><tr><th>항목</th><th>읽은 값</th><th>출처</th></tr></thead><tbody>';
    state.extracted.forEach(function (f) {
      html += '<tr><td>' + esc(f.label) + '</td><td><b>' + esc(typeof f.value === 'number' ? won(f.value) : f.value) + '</b></td>' +
        '<td class="basis">' + esc(f.source) + '</td></tr>';
    });
    html += '</tbody></table></div>';
    host.innerHTML = html;
  }

  /* ── 진단 ─────────────────────────────────────────────── */
  var CERT_SPECS = [
    { cardKey: 'dept', certKey: 'lab', name: '연구개발전담부서', pos: 1, labKind: 'dept' },
    { cardKey: 'lab', certKey: 'lab', name: '기업부설연구소', pos: 2, labKind: 'institute' },
    { cardKey: 'venture', certKey: 'venture', name: '벤처기업확인', pos: 3 },
    { cardKey: 'innobiz', certKey: 'innobiz', name: '이노비즈', pos: 4 },
    { cardKey: 'mainbiz', certKey: 'mainbiz', name: '메인비즈', pos: 5 }
  ];

  function certStatus(res, cert) {
    var gates = res.gates || [];
    if (gates.some(function (g) { return !g.ok && !g.missing; })) return 'fail';
    var items = (res.items || []).filter(function (i) { return i.id !== 'variant'; });
    var knownMiss = items.filter(function (i) { return i.state !== 'full' && !i.missing; });
    var unknown = items.filter(function (i) { return i.missing; });
    var ready = (cert.readyRule || []).map(function (id) { return items.filter(function (i) { return i.id === id; })[0]; });
    if (gates.some(function (g) { return g.missing; })) return 'unknown';
    if (ready.some(function (i) { return i && i.missing; })) return 'unknown';
    if (knownMiss.length) return 'need';
    if (unknown.length) return 'unknown';
    return 'ok';
  }
  var STATUS = {
    ok: { label: '요건 충족', cls: 'st-ok' },
    need: { label: '보완 필요', cls: 'st-need' },
    fail: { label: '요건 미달', cls: 'st-fail' },
    unknown: { label: '확인 필요', cls: 'st-unknown' }
  };

  /* 상태 문구는 우리가 직접 쓴다 — 엔진의 예상점수(자체 가중치) 문구는 화면에 쓰지 않는다 */
  function reasonOf(card) {
    if (card.status === 'ok') return '판정 가능한 인정요건을 모두 충족했습니다. 신청 서류를 준비하세요.';
    if (card.status === 'need') return '일부 요건이 미충족입니다. 아래 부족 항목부터 보완하세요.';
    if (card.status === 'fail') {
      var f = (card.res.gateFail || []).map(function (g) { return g.failMsg || g.name; }).join(' ');
      return f || '신청 자격 요건을 충족하지 못했습니다.';
    }
    return '입력값으로 판정할 수 없는 항목이 있습니다. 해당 서류·평가 결과를 확인해 주세요.';
  }

  function runDiagnose() {
    var f = gather();
    var rDept = E.diagnose(C, Object.assign({}, f, { labKind: 'dept' }));
    var rInst = E.diagnose(C, Object.assign({}, f, { labKind: 'institute' }));
    function pick(r, key) { return r.results.filter(function (x) { return x.key === key; })[0]; }

    var cards = CERT_SPECS.map(function (spec) {
      var res = spec.labKind === 'dept' ? pick(rDept, 'lab') : spec.labKind === 'institute' ? pick(rInst, 'lab') : pick(rInst, spec.certKey);
      var cert = C.certifications[spec.certKey];
      var st = certStatus(res, cert);
      var full = res.items.filter(function (i) { return i.state === 'full'; }).length;
      var judged = res.items.filter(function (i) { return i.state === 'full' || (i.state !== 'full' && !i.missing); }).length;
      return {
        spec: spec, res: res, cert: cert, status: st,
        rate: judged ? Math.round(full / judged * 100) : null,
        full: full, judged: judged, unknown: res.items.filter(function (i) { return i.missing; }).length
      };
    });

    var jobinvRes = pick(rInst, 'jobinv');
    var jobinvCard = {
      spec: { cardKey: 'jobinv', certKey: 'jobinv', name: '직무발명보상제도', pos: 6 },
      res: jobinvRes, cert: C.certifications.jobinv,
      status: certStatus(jobinvRes, C.certifications.jobinv),
      rate: null, full: 0, judged: 0, unknown: 0
    };
    jobinvCard.full = jobinvRes.items.filter(function (i) { return i.state === 'full'; }).length;
    jobinvCard.judged = jobinvRes.items.filter(function (i) { return i.state === 'full' || !i.missing; }).length;
    jobinvCard.rate = jobinvCard.judged ? Math.round(jobinvCard.full / jobinvCard.judged * 100) : null;

    var val = V.evaluate({
      shares: f.shares, equity: f.equity, assets: f.assets,
      realEstateBook: f.realEstateBook, noRealEstate: f.noRealEstate === true,
      realEstateValue: f.realEstateValue, indirectRealEstate: f.indirectRealEstate,
      capRate: f.capRate, evalDate: f.evalDate, openDate: f.openDate,
      netIncomes: [f.netIncome0, f.netIncome1, f.netIncome2],
      repOwnPct: f.repOwnPct,
      market: { exists: f.marketExists === true, perShare: f.marketPerShare, trade: f.recentTrade === true, relatedParty: f.relatedParty === true }
    });

    var estate = val.ownerValue !== null ? val.ownerValue : val.companyValue;
    var succ = S.analyze({
      giftValue: estate,
      inheritValue: estate === null ? null : estate + (Number(f.inheritExtra) || 0),
      bizValue: estate,
      successionYears: f.successionYears,
      giftDeduction: f.giftDeduction,
      children: f.children,
      hasSpouse: f.hasSpouse === 'yes',
      smeOk: f.smeOk, midOk: f.midOk
    });

    state.form = f;
    state.out = { cards: cards, jobinv: jobinvCard, val: val, succ: succ, estateSource: val.ownerValue !== null ? 'owner' : 'company' };
    renderTop();
    renderCertPane();
    renderValuePane();
    renderSuccPane();
    renderDocsPane();
    renderBasis();
    buildPrint();
    show('screen-result');
    switchTo('cert');
  }

  function switchTo(key) {
    $$('.result-tabs .tab').forEach(function (x) { x.classList.toggle('is-on', x.dataset.rtab === key); });
    $$('.rpane').forEach(function (p) { p.classList.toggle('is-on', p.dataset.rpane === key); });
  }

  /* ── 상단 요약 ─────────────────────────────────────────── */
  function renderTop() {
    var f = state.form, o = state.out;
    var asOf = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    var ready = o.cards.filter(function (c) { return c.status === 'ok'; });
    var html = '<div class="res-top">' +
      '<div class="kicker">기업 통합진단 결과 · ' + esc(asOf) + '</div>' +
      '<h1>' + esc(f.companyName || '(회사명 미입력)') + ' <span class="muted" style="font-weight:600;font-size:14px">' + esc(f.bizNo || '') + '</span></h1>' +
      '<div class="res-meta">' +
        '<span class="m">업력 <b>' + (E.yearsSince(f.openDate, f._now) != null ? E.yearsSince(f.openDate, f._now).toFixed(1) + '년' : '—') + '</b></span>' +
        '<span class="m">상시근로자 <b>' + (f.employees || '—') + '명</b></span>' +
        '<span class="m">매출 <b>' + won(f.revenue) + '</b></span>' +
        '<span class="m">연구개발비 <b>' + won(f.rndCost) + '</b>' + (f.rndCost && f.revenue ? ' (' + pct(f.rndCost, f.revenue) + ')' : '') + '</span>' +
        '<span class="m">부채비율 <b>' + (f.equity > 0 && f.liabilities != null ? Math.round(f.liabilities / f.equity * 100) + '%' : '—') + '</b></span>' +
        '<span class="m">중소기업 <b>' + (f.smeOk ? '예' : '아니오') + '</b></span>' +
      '</div>';

    html += '<div class="kpi-row">' +
      kpi('요건 충족 인증', ready.length + '개', ready.length ? ready.map(function (c) { return c.spec.name; }).join(' · ') : '아래 보완 항목부터') +
      kpi('1주당 평가액', o.val.price.perShare === null ? '—' : Number(o.val.price.perShare).toLocaleString('ko-KR') + '원',
        o.val.price.source === 'market' ? '시가 기준' : (o.val.type.code ? o.val.type.label : '입력 확인 필요')) +
      kpi('최대주주 지분가치', o.val.ownerValue === null ? (o.val.companyValue === null ? '—' : won(o.val.companyValue)) : won(o.val.ownerValue),
        f.repOwnPct != null ? '지분 ' + f.repOwnPct + '%' : '지분율 미입력 — 회사 전체 가치') +
      kpi('가업상속공제 절감', o.succ.bizInherit && o.succ.bizInherit.applicable ? eok(o.succ.bizInherit.savingWithLocal) : '—',
        o.succ.bizInherit && o.succ.bizInherit.applicable ? '경영 ' + o.succ.bizInherit.years + '년 · 한도 ' + eok(o.succ.bizInherit.limit) : '경영 10년 미만 또는 미입력') +
      '</div>';

    html += '<div class="status-row">' + o.cards.map(function (c) {
      return '<span class="status-chip ' + STATUS[c.status].cls + '"><i>' + c.spec.pos + '</i>' + esc(c.spec.name) + ' <b>' + STATUS[c.status].label + '</b></span>';
    }).join('') + '<span class="status-chip st-6th"><i>6</i>직무발명보상제도 <b>별도 진단</b></span></div>';

    if (o.val.price.perShare === null) {
      html += '<p class="res-note warn"><b>주식평가 계산 불가:</b> ' + o.val.missing.map(function (m) { return esc(m.label); }).join(', ') +
        ' — 해당 값을 입력하면 바로 계산됩니다.</p>';
    }
    html += '<p class="res-note">인증 판정은 법령·고시 요건과 기관 심사 항목을 대조한 <b>사전점검</b>입니다. 배점표는 공식 원문을 그대로 옮겼고, 자체 가중치 점수는 쓰지 않습니다.' +
      ' 주식평가·세액은 입력값 기준 <b>잠정 검산값</b>입니다.</p></div>';
    $('#resultTop').innerHTML = html;
  }

  function kpi(label, value, sub) {
    return '<div class="kpi"><div class="k">' + esc(label) + '</div><div class="v">' + value + '</div><div class="s">' + esc(sub) + '</div></div>';
  }

  /* ── ① 인증 패널 ──────────────────────────────────────── */
  function renderCertPane() {
    var o = state.out;
    var html = '<div class="pane-intro"><h2>① 5대 인증 갭 분석</h2>' +
      '<p>연구개발전담부서 · 기업부설연구소 · 벤처기업확인 · 이노비즈 · 메인비즈를 각각 진단합니다. ' +
      '요건 수치는 <b>기준일 ' + esc(C.meta.asOf) + '</b> 법령·고시 기준이고, 배점표는 인증기관 원문을 그대로 옮겼습니다.</p></div>';
    html += o.cards.map(cardHTML).join('');
    html += jobinvHTML(o.jobinv);
    $('#paneCert').innerHTML = html;

    $$('#paneCert .card-head').forEach(function (h) {
      h.addEventListener('click', function () { h.parentElement.classList.toggle('open'); });
    });
    $$('#paneCert [data-variant]').forEach(function (btn) {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();
        var card = btn.closest('.card');
        var idx = Number(btn.dataset.variant);
        $$('[data-variant]', card).forEach(function (b) { b.classList.toggle('on', b === btn); });
        var res = state.out.cards.filter(function (x) { return x.spec.cardKey === card.dataset.cert; })[0];
        var tbl = card.querySelector('[data-variant-table]');
        if (tbl && res.res.variants) tbl.innerHTML = itemsTable(res.res.variants[idx].items);
      });
    });
    var first = $('#paneCert .card[data-cert="' + bestKey() + '"]');
    if (first) first.classList.add('open');
    if (OU && OU.bindSelfChecks) OU.bindSelfChecks($('#paneCert'));
  }

  function bestKey() {
    var c = state.out.cards.slice().sort(function (a, b) {
      return (b.rate || 0) - (a.rate || 0) || (a.unknown - b.unknown);
    })[0];
    return c ? c.spec.cardKey : 'lab';
  }

  function cardHTML(card) {
    var res = card.res, cert = card.cert, spec = card.spec;
    var st = STATUS[card.status];
    return '<article class="card" data-cert="' + spec.cardKey + '">' +
      '<header class="card-head">' +
        '<div class="pos-badge">' + spec.pos + '</div>' +
        '<div class="card-title">' +
          '<div class="pos">' + spec.pos + '. ' + esc(cert.shortName) + '</div>' +
          '<h3>' + esc(spec.name) + '</h3>' +
          '<div class="sub">' + esc(cert.sub) + '</div>' +
        '</div>' +
        '<div class="card-right">' +
          (card.rate !== null ? '<span class="rate">요건 충족률 <b>' + card.rate + '%</b></span>' : '') +
          '<span class="badge-status ' + st.cls + '">' + st.label + '</span>' +
          '<span class="caret">▼</span>' +
        '</div>' +
      '</header>' +
      '<div class="card-body">' + renumber(
        videoBlock(cert, spec.cardKey) +
        itemsSection(card) +
        (spec.cardKey === 'lab' || spec.cardKey === 'dept' ? (OU ? OU.labManualBlock(spec.cardKey) : '') : '') +
        (OU ? OU.certBlock(spec.certKey === 'lab' ? '' : spec.certKey) : '') +
        (OU && (spec.cardKey === 'lab' || spec.cardKey === 'dept') ? OU.requirementBlock(spec.certKey, spec.name) : '') +
        fixesSection(res) +
        manualSection(cert) +
        linksSection(cert)
      ) +
      '</div></article>';
  }

  /* 카드 안 섹션 번호를 1부터 순서대로 다시 매긴다 */
  function renumber(html) {
    var i = 0;
    return String(html).replace(/<span class="n">\d+<\/span>/g, function () {
      i++;
      return '<span class="n">' + i + '</span>';
    });
  }

  /* 같은 인증 데이터를 쓰는 전담부서 카드는 영상 설명을 따로 준다 */
  var VIDEO_OVERRIDE = {
    dept: {
      title: '연구개발전담부서 신고 안내',
      summary: [
        '전담부서는 기업규모와 관계없이 연구전담요원 1명 이상이면 신청할 수 있습니다.',
        '독립된 연구공간(바닥 2m 이상 벽체 포함)과 연구전용 기자재가 필요합니다.',
        '연구 외 업무를 전담하는 상시 인력이 별도로 있어야 합니다.'
      ]
    }
  };

  function videoBlock(cert, key) {
    /* 6대 인증 롱폼 영상이 탑재된 카드는 페이지 안 HTML5 플레이어로 바로 재생 */
    var lib = window.KBZ_VIDEOS;
    var local = lib && lib.forCard ? lib.forCard(key) : null;
    if (local) return localVideoBlock(local, cert);

    var v = Object.assign({}, cert.video || {}, VIDEO_OVERRIDE[key] || {});
    var id = (v.youtubeId || '').trim();
    var inner = id
      ? '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id) + '?rel=0" title="' + esc(v.title || cert.name) +
        '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen loading="lazy"></iframe>'
      : '<div class="video-ph"><div class="play">▶</div><div class="t">설명 영상 자리</div><div class="s">롱폼·개별편 영상이 연결되면 여기에서 재생됩니다</div></div>';
    var sum = (v.summary || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    return '<div class="sec video-sec"><div class="sec-h"><span class="n">1</span>설명 영상 <span class="tag">' + (id ? 'YouTube' : '영상 준비 중') + '</span></div>' +
      '<div class="video-wrap" data-video-id="' + esc(id) + '" data-video-kind="' + esc(key) + '">' +
      '<div class="video-box">' + inner + '</div>' +
      '<div class="video-info"><h4>' + esc(v.title || (cert.name + ' 설명 영상')) + '</h4>' +
      '<div class="muted" style="font-size:12px;margin-bottom:6px">이 영상에서 다루는 것</div><ul>' + sum + '</ul>' +
      '<a class="manual-link" href="' + manualHref(cert) + '">📘 단계별 매뉴얼 보기 →</a></div></div></div>';
  }

  /* 인증 카드 안 영상 + 수강생·고객 전달용 링크 */
  function localVideoBlock(v, cert) {
    var lib = window.KBZ_VIDEOS;
    var watch = lib.url(v.id);
    var sum = (v.summary || []).map(function (s) { return '<li>' + esc(s) + '</li>'; }).join('');
    return '<div class="sec video-sec">' +
      '<div class="sec-h"><span class="n">1</span>설명 영상 <span class="tag">롱폼 실습 가이드 · ' + esc(v.name) + '</span></div>' +
      '<div class="video-wrap" data-video-id="' + esc(v.id) + '" data-video-kind="' + esc(v.cardKey) + '">' +
      '<div class="video-box">' +
        '<video class="kbz-video" controls preload="metadata" playsinline poster="' + esc(v.poster) + '" title="' + esc(v.title) + '">' +
          '<source src="' + esc(v.file) + '" type="video/mp4">' +
          (v.captions ? '<track kind="captions" src="' + esc(v.captions) + '" srclang="ko" label="한국어" default>' : '') +
          '이 브라우저에서는 영상을 재생할 수 없습니다. <a href="' + esc(v.file) + '">영상 파일 열기</a>' +
        '</video>' +
      '</div>' +
      '<div class="video-info"><h4>' + esc(v.title) + ' <span class="video-sub">' + esc(v.sub) + '</span></h4>' +
      '<div class="muted" style="font-size:12px;margin-bottom:6px">이 영상에서 다루는 것</div><ul>' + sum + '</ul>' +
      '<a class="manual-link" href="' + manualHref(cert) + '">📘 단계별 매뉴얼 보기 →</a></div></div>' +
      '<div class="share-link">' +
        '<div class="share-head"><b>수강생·고객 전달용 링크</b><span>비밀번호 없이 링크만 누르면 바로 재생됩니다</span></div>' +
        '<div class="share-row">' +
          '<input class="share-url" type="text" readonly value="' + esc(watch) + '" aria-label="' + esc(v.name) + ' 전달용 영상 링크" onfocus="this.select()">' +
          '<button type="button" class="share-copy" data-share-url="' + esc(watch) + '">링크 복사</button>' +
          '<a class="share-open" href="video.html?id=' + encodeURIComponent(v.id) + '" target="_blank" rel="noopener">새 창 열기 ↗</a>' +
        '</div>' +
      '</div>' +
    '</div>';
  }

  function itemsSection(card) {
    var res = card.res, cert = card.cert;
    var variantBar = '';
    if (res.variants && res.variants.length) {
      variantBar = '<div class="variant-tabs">' + res.variants.map(function (v, i) {
        return '<button type="button" data-variant="' + i + '" class="' + (i === 0 ? 'on' : '') + '">' + esc(v.name) + '</button>';
      }).join('') + '<span>가장 유리한 유형: <b>' + esc(res.recommendedVariant) + '</b></span></div>';
    }
    return '<div class="sec"><div class="sec-h"><span class="n">2</span>요건 점검표 <span class="tag">충족 ' + card.full + ' / 판정 ' + card.judged +
      (card.unknown ? ' · 확인 필요 ' + card.unknown : '') + '</span></div>' +
      variantBar +
      '<div class="tbl-wrap"><table class="items" data-variant-table>' + itemsTable(res.items) + '</table></div>' +
      '<p class="basis">' + esc(reasonOf(card)) + '</p>' +
      (cert.eval && cert.eval.pass ? '<p class="basis">공식 합격 기준: <b>' + esc(cert.eval.pass) + '</b>' + (cert.eval.total ? ' · ' + cert.eval.total + '점 만점' : '') + '</p>' : '') +
      '</div>';
  }

  function itemsTable(items) {
    var head = '<colgroup><col style="width:40%"><col style="width:28%"><col style="width:20%"><col style="width:12%"></colgroup>' +
      '<thead><tr><th>항목</th><th>기준</th><th>현재</th><th>상태</th></tr></thead>';
    var body = '<tbody>' + items.map(function (i) {
      var cls = i.state === 'full' ? 'state-full' : i.state === 'partial' ? 'state-partial' : 'state-miss';
      var label = i.state === 'full' ? '충족' : i.state === 'partial' ? '부분' : (i.missing ? '확인 필요' : '미충족');
      return '<tr><td><b>' + esc(i.name) + '</b><div class="law">' + esc(i.law || '') + '</div>' +
        (i.basis ? '<div class="basis">' + esc(i.basis) + '</div>' : '') + '</td>' +
        '<td class="basis">' + esc(i.need) + '</td><td>' + esc(i.current) + '</td>' +
        '<td><span class="state-dot ' + cls + '"><i></i>' + label + '</span></td></tr>';
    }).join('') + '</tbody>';
    return head + body;
  }

  function fixesSection(res) {
    var fixes = (res.fixes || []).slice(0, 5);
    if (!fixes.length) return '<div class="sec"><div class="sec-h"><span class="n">4</span>부족 항목</div><p class="muted">부족한 항목이 없습니다. 신청 서류를 준비하세요.</p></div>';
    return '<div class="sec"><div class="sec-h"><span class="n">4</span>부족 항목과 보완 방법 <span class="tag">우선순위 순</span></div>' +
      fixes.map(function (x) {
        var cls = x.state === 'partial' ? 'state-partial' : 'state-miss';
        return '<div class="fix"><div><div class="t">' + esc(x.name) + ' <span class="state-dot ' + cls + '"><i></i>' +
          (x.state === 'partial' ? '부분' : x.missing ? '확인 필요' : '미충족') + '</span></div>' +
          '<div class="d">' + esc(x.howto || '') + '</div>' +
          '<div class="basis">현재 ' + esc(x.current) + ' → 기준 ' + esc(x.need) + (x.note ? ' · ' + esc(x.note) : '') + '</div></div></div>';
      }).join('') + '</div>';
  }

  function manualSection(cert) {
    var steps = (cert.apply && cert.apply.steps || []).map(function (s) {
      return '<li><b>' + esc(s.name) + '</b><span>' + [s.period, s.detail].filter(Boolean).map(esc).join(' · ') + '</span></li>';
    }).join('');
    var docs = (cert.apply && cert.apply.docs || []).map(function (d) { return '<span>' + esc(d) + '</span>'; }).join('');
    var timing = (cert.apply && cert.apply.timing || []).map(function (t) {
      return '<div><span>' + esc(t.k) + '</span><b>' + esc(t.v) + '</b></div>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">5</span>단계별 매뉴얼 <span class="tag">' + esc((cert.org || '').split('·')[0].trim()) + '</span></div>' +
      '<div class="two-col"><div><ol class="steps">' + steps + '</ol></div>' +
      '<div><div class="kv">' + timing + '<div><span>수수료</span><b>' + esc(cert.fee) + '</b></div></div>' +
      '<div class="muted" style="margin:12px 0 6px">준비 서류</div><div class="docs">' + docs + '</div></div></div>' +
      '<div class="actions"><a class="btn" href="' + manualHref(cert) + '">📘 ' + esc(cert.name) + ' 매뉴얼 전체 보기</a></div>' +
      '</div>';
  }

  function linksSection(cert) {
    var links = (cert.links || []).map(function (l) {
      return '<a href="' + esc(l.url) + '" target="_blank" rel="noopener">' + esc(l.label) + ' ↗</a>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">6</span>신청·확인 사이트</div><div class="link-list">' + links + '</div>' +
      '<p class="basis" style="margin-top:8px">근거: ' + esc(cert.law) + '</p></div>';
  }

  /* 6번째 · 직무발명보상제도 */
  function jobinvHTML(card) {
    var res = card.res, cert = card.cert, st = STATUS[card.status];
    return '<article class="card card-6th open" data-cert="jobinv">' +
      '<header class="card-head">' +
        '<div class="pos-badge gold">6</div>' +
        '<div class="card-title"><div class="pos">6th — 별도</div><h3>' + esc(cert.name) + ' <span class="badge-6th">6th · 별도</span></h3>' +
        '<div class="sub">' + esc(cert.sub) + '</div></div>' +
        '<div class="card-right"><span class="badge-status ' + st.cls + '">' + st.label + '</span><span class="caret">▼</span></div>' +
      '</header>' +
      '<div class="card-body">' + renumber(
        videoBlock(cert, 'jobinv') +
        '<div class="tax-link">직무발명보상제도를 갖추면 종업원이 받는 <b>직무발명보상금을 연 700만원까지 비과세</b>로 처리할 수 있습니다' +
        '(소득세법 §12③어목, 시행령 §17의3①). 단, 대표·지배주주와 그 친족이 받는 보상금은 제외됩니다(시행령 §17의3②).</div>' +
        '<div class="sec"><div class="sec-h"><span class="n">1</span>요건 점검표 <span class="tag">공식 배점 30·30·40</span></div>' +
        '<div class="tbl-wrap"><table class="items">' + itemsTable(res.items) + '</table></div>' +
        '<p class="basis">' + esc(reasonOf(card)) + '</p></div>' +
        (OU ? OU.requirementBlock('jobinv', '직무발명보상제도') : '') +
        fixesSection(res) + manualSection(cert) + linksSection(cert)
      ) +
      '</div></article>';
  }

  /* ── ② 주식평가 패널 ──────────────────────────────────── */
  function renderValuePane() {
    var o = state.out, v = o.val, f = state.form;
    var html = '<div class="pane-intro"><h2>② 비상장주식 평가</h2>' +
      '<p>평가기준일 → 시가 존재 → 부동산등 비율 → 순손익가치·순자산가치 → 1주당 평가액 순서로 판단합니다. ' +
      '각 단계의 계산식은 접어서 확인할 수 있습니다.</p></div>';

    if (v.missing.length) {
      html += '<div class="callout warn"><b>계산에 필요한 값이 비어 있습니다.</b><ul>' +
        v.missing.map(function (m) { return '<li>' + esc(m.label) + '</li>'; }).join('') + '</ul>' +
        '<p>값을 넣으면 바로 계산됩니다. 확인되지 않은 값은 추정하지 않습니다.</p></div>';
    }

    html += '<div class="step-card"><div class="step-n">1</div><div class="step-b">' +
      '<h3>평가기준일·시가 판정</h3>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>평가기준일</td><td>' + esc(f.evalDate || '—') + '</td></tr>' +
      '<tr><td>시가 존재</td><td>' + (f.marketExists ? '있음 — 시가 우선' : '없음 — 보충적 평가') + '</td></tr>' +
      '<tr><td>최근 거래사례</td><td>' + (f.recentTrade ? '있음' : '없음/미확인') + '</td></tr>' +
      '<tr><td>특수관계자 거래</td><td>' + (f.relatedParty ? '있음 — 시가 인정 제한 가능' : '없음') + '</td></tr>' +
      '</tbody></table>' +
      '<p class="basis">시가는 불특정 다수인 사이에 성립하는 가액이며, 매매사례·감정가액 등이 있으면 보충적 평가보다 우선합니다(상증세법 §60②, §63①).</p>' +
      '</div></div>';

    html += '<div class="step-card"><div class="step-n">2</div><div class="step-b">' +
      '<h3>부동산등 비율 → 적용 산식</h3>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>부동산등 가액</td><td>' + won(v.realEstate.used) + (v.realEstate.value !== null ? ' (평가액 기준)' : ' (장부가 기준)') + '</td></tr>' +
      '<tr><td>간접보유 부동산</td><td>' + won(v.realEstate.indirect) + '</td></tr>' +
      '<tr><td>자산총계</td><td>' + won(v.input.assets) + '</td></tr>' +
      '<tr><td>부동산등 비율</td><td><b>' + (v.realEstate.ratio === null ? '—' : v.realEstate.ratio.toFixed(1) + '%') + '</b></td></tr>' +
      '<tr><td>평가유형</td><td><b>' + esc(v.type.label) + '</b></td></tr>' +
      '</tbody></table>' +
      '<p class="basis">' + esc(v.type.reason) + '</p>' +
      (v.type.band ? '<details class="more"><summary>적용 산식 보기</summary><code class="formula">' + esc(v.type.band.formula) + '</code><p class="basis">' + esc(v.type.band.law) + '</p></details>' : '') +
      '</div></div>';

    html += '<div class="step-card"><div class="step-n">3</div><div class="step-b">' +
      '<h3>순손익가치</h3>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>1주당 순손익 (당기·전기·전전기)</td><td>' + v.netIncome.perShare.map(function (x, i) {
        return (v.netIncome.amounts[i] === null ? '—' : Number(v.netIncome.amounts[i]).toLocaleString('ko-KR') + '원') +
          ' <span class="muted">(' + (x === null ? '—' : Math.round(x).toLocaleString('ko-KR') + '원/주') + ')</span>';
      }).join('<br>') + '</td></tr>' +
      '<tr><td>가중평균 순손익액</td><td><b>' + (v.netIncome.weightedPerShare === null ? '—' : Math.round(v.netIncome.weightedPerShare).toLocaleString('ko-KR') + '원/주') + '</b>' +
        (v.netIncome.clamped ? ' <span class="tag">음수 → 0</span>' : '') + '</td></tr>' +
      '<tr><td>순손익가치환원율</td><td>' + (v.netIncome.capRate * 100).toFixed(0) + '%</td></tr>' +
      '<tr><td>1주당 순손익가치</td><td><b>' + (v.netIncome.value === null ? '—' : Math.round(v.netIncome.value).toLocaleString('ko-KR') + '원') + '</b></td></tr>' +
      '</tbody></table>' +
      (v.netIncome.formula ? '<details class="more"><summary>계산식 보기</summary><code class="formula">가중평균 = ' + esc(v.netIncome.formula) +
        '<br>순손익가치 = ' + Math.round(v.netIncome.weightedPerShare).toLocaleString('ko-KR') + ' ÷ ' + (v.netIncome.capRate * 100).toFixed(0) + '% = ' +
        Math.round(v.netIncome.value).toLocaleString('ko-KR') + '원</code><p class="basis">상증세법 시행령 §56①, 시행규칙 §17(순손익가치환원율 연 10%)</p></details>' : '') +
      '</div></div>';

    html += '<div class="step-card"><div class="step-n">4</div><div class="step-b">' +
      '<h3>순자산가치</h3>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>자본총계(장부가)</td><td>' + won(v.netAsset.equity) + '</td></tr>' +
      '<tr><td>부동산 평가 조정</td><td>' + (v.netAsset.adjustment ? (v.netAsset.adjustment > 0 ? '+' : '') + won(v.netAsset.adjustment) : '없음') + '</td></tr>' +
      '<tr><td>상증세법상 순자산가액(잠정)</td><td><b>' + won(v.netAsset.value) + '</b></td></tr>' +
      '<tr><td>발행주식총수</td><td>' + (v.input.shares === null ? '—' : Number(v.input.shares).toLocaleString('ko-KR') + '주') + '</td></tr>' +
      '<tr><td>1주당 순자산가치</td><td><b>' + (v.netAsset.perShare === null ? '—' : Math.round(v.netAsset.perShare).toLocaleString('ko-KR') + '원') + '</b></td></tr>' +
      '</tbody></table>' +
      (v.netAsset.formula ? '<details class="more"><summary>계산식 보기</summary><code class="formula">' + esc(v.netAsset.formula) + ' = ' +
        Math.round(v.netAsset.perShare).toLocaleString('ko-KR') + '원</code><p class="basis">상증세법 시행령 §54②·§55① (순자산가액이 0 이하이면 0원)</p></details>' : '') +
      '</div></div>';

    html += '<div class="step-card"><div class="step-n">5</div><div class="step-b">' +
      '<h3>가중평균과 하한</h3>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>가중평균액</td><td>' + (v.weighted === null ? '—' : Math.round(v.weighted.value).toLocaleString('ko-KR') + '원') + '</td></tr>' +
      '<tr><td>하한 (순자산가치 × ' + (v.floor ? Math.round(v.floor.rate * 100) : 80) + '%)</td><td>' + (v.floor === null ? '—' : Math.round(v.floor.value).toLocaleString('ko-KR') + '원') + '</td></tr>' +
      '<tr><td>하한 적용</td><td>' + (v.floor && v.floor.applied ? '<b>적용됨</b>' : '미적용') + '</td></tr>' +
      '</tbody></table>' +
      (v.weighted && v.weighted.formula ? '<details class="more"><summary>계산식 보기</summary><code class="formula">' + esc(v.weighted.formula) + ' = ' +
        Math.round(v.weighted.value).toLocaleString('ko-KR') + '원</code></details>' : '') +
      '</div></div>';

    html += '<div class="result-hero">' +
      '<div class="rh-k">1주당 평가액</div><div class="rh-v">' + (v.price.perShare === null ? '—' : Number(v.price.perShare).toLocaleString('ko-KR') + '원') + '</div>' +
      '<div class="rh-s">' + esc(v.price.source === 'market' ? '시가 기준 (상증세법 §60②)' : v.price.basis) + '</div>' +
      '<div class="rh-grid">' +
      '<div><span>전체 기업가치</span><b>' + won(v.companyValue) + '</b></div>' +
      '<div><span>최대주주 지분가치</span><b>' + won(v.ownerValue) + '</b>' +
      (state.form.repOwnPct != null ? '<i>지분 ' + state.form.repOwnPct + '%</i>' : '<i>지분율 미입력 — 회사 전체 가치</i>') + '</div>' +
      '</div></div>';

    if (v.price.source === 'market' && v.price.supplementary !== null) {
      html += '<p class="res-note">참고: 보충적 평가액은 ' + Number(v.price.supplementary).toLocaleString('ko-KR') + '원입니다. 시가가 인정되면 시가를 씁니다.</p>';
    }
    if (v.notes.length) {
      html += '<div class="notes"><h4>확인·주의 사항</h4><ul>' + v.notes.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul></div>';
    }
    html += '<div class="disclaimer">본 평가는 제공자료 기준의 사전검토이며, 최종 세무신고 또는 거래 실행 전에는 세무전문가의 검산과 최신 법령 확인이 필요합니다.</div>';
    $('#paneValue').innerHTML = html;
  }

  /* ── ③ 승계 패널 ──────────────────────────────────────── */
  function renderSuccPane() {
    var o = state.out, s = o.succ, f = state.form;
    var estate = s.estateValue;
    var html = '<div class="pane-intro"><h2>③ 승계 세액 시나리오</h2>' +
      '<p>같은 주식가액을 <b>지금 증여</b>할 때와 <b>상속</b>할 때로 나눠 비교합니다. 가업상속공제 한도는 경영기간으로 판정합니다(10/20/30년 → 300/400/600억).</p></div>';

    if (estate === null) {
      html += '<div class="callout warn"><b>증여·상속 대상 가액이 없습니다.</b><p>② 주식평가에서 발행주식총수·순자산·순손익을 입력하면 지분가치가 계산되어 이 화면에 자동 반영됩니다.</p></div>';
      $('#paneSucc').innerHTML = html;
      return;
    }

    html += '<div class="callout info">과세 대상 가액: <b>' + eok(estate) + '</b> — ' +
      (o.estateSource === 'owner' ? '최대주주 지분가치(' + state.form.repOwnPct + '%)' : '회사 전체 가치(지분율 미입력)') +
      (f.inheritExtra ? ' / 상속재산에 기타 재산 ' + eok(f.inheritExtra) + ' 합산' : '') + '</div>';

    html += '<div class="compare-wrap"><table class="compare"><thead><tr><th>구분</th><th class="num">과세표준</th><th class="num">세액(지방세 포함)</th><th>비고</th></tr></thead><tbody>';
    if (s.gift.ok) {
      html += '<tr><td><b>증여세</b><div class="basis">' + esc(s.gift.deduction.label) + ' 공제 ' + eok(s.gift.deduction.amount) + '</div></td>' +
        '<td class="num">' + eok(s.gift.taxable) + '</td><td class="num"><b>' + eok(s.gift.taxWithLocal) + '</b></td>' +
        '<td class="basis">누진 10~50% · 실효 ' + (s.gift.effectiveRate * 100).toFixed(1) + '%</td></tr>';
    }
    if (s.inherit.ok) {
      html += '<tr><td><b>상속세</b><div class="basis">공제 ' + eok(s.inherit.deductions.total) + ' (일괄·인적 ' + eok(s.inherit.deductions.base) +
        (s.inherit.deductions.spouse ? ' + 배우자 ' + eok(s.inherit.deductions.spouse) : '') + ')</div></td>' +
        '<td class="num">' + eok(s.inherit.taxable) + '</td><td class="num"><b>' + eok(s.inherit.taxWithLocal) + '</b></td>' +
        '<td class="basis">누진 10~50% · 실효 ' + (s.inherit.effectiveRate * 100).toFixed(1) + '%</td></tr>';
    }
    if (s.bizInherit.applicable) {
      html += '<tr class="hl"><td><b>상속세 + 가업상속공제</b><div class="basis">한도 ' + eok(s.bizInherit.limit) + ' · 공제 ' + eok(s.bizInherit.deduct) + '</div></td>' +
        '<td class="num">' + eok(s.bizInherit.taxable) + '</td><td class="num"><b>' + eok(s.bizInherit.taxWithLocal) + '</b></td>' +
        '<td class="basis">절감 ' + eok(s.bizInherit.savingWithLocal) + '</td></tr>';
    }
    if (s.giftSpecial.applicable) {
      html += '<tr><td><b>가업승계 증여특례</b><div class="basis">한도 ' + eok(s.giftSpecial.limit) + ' · 10% 단일세율</div></td>' +
        '<td class="num">' + eok(s.giftSpecial.taxable) + '</td><td class="num"><b>' + eok(s.giftSpecial.taxWithLocal) + '</b></td>' +
        '<td class="basis">5년 사후관리</td></tr>';
    }
    html += '</tbody></table></div>';

    html += '<div class="two-col cards2">' +
      '<div class="mini-card"><h4>가업상속공제 판정</h4>' +
      '<table class="kv-table"><tbody>' +
      '<tr><td>경영기간</td><td>' + (s.bizInherit.years === undefined || s.bizInherit.years === null ? '—' : s.bizInherit.years + '년') + '</td></tr>' +
      '<tr><td>공제 한도</td><td>' + (s.bizInherit.limit ? eok(s.bizInherit.limit) : '—') + '</td></tr>' +
      '<tr><td>적용 가능</td><td>' + (s.bizInherit.applicable ? '<b class="ok">가능</b>' : '<b class="no">' + esc(s.bizInherit.reason || '요건 미충족') + '</b>') + '</td></tr>' +
      '<tr><td>공제액</td><td>' + (s.bizInherit.applicable ? eok(s.bizInherit.deduct) : '—') + '</td></tr>' +
      '</tbody></table><p class="basis">' + esc(s.bizInherit.note || '') + '</p></div>' +
      '<div class="mini-card"><h4>절감 포인트</h4><ol class="points">' +
      s.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol></div>' +
      '</div>';

    html += '<div class="notes"><h4>계산 가정</h4><ul>' +
      '<li>' + esc(s.gift.note || '') + '</li>' +
      '<li>' + esc(s.inherit.note || '') + '</li>' +
      '<li>' + esc(s.giftSpecial.note || '') + '</li>' +
      '<li>세율표: 상속세 및 증여세법 §26 (1억 이하 10% ~ 30억 초과 50%), 지방소득세 10% 포함.</li>' +
      '<li>최대주주 할증평가(상증세법 §63③)는 중소·중견기업을 제외하므로 이 계산에 반영하지 않았습니다. 대기업이거나 제외 대상이 아니면 20% 가산 여부를 확인해야 합니다.</li>' +
      '</ul></div>';
    html += '<div class="disclaimer">' + esc(s.disclaimer) + '</div>';
    $('#paneSucc').innerHTML = html;
  }

  /* ── ④ 매뉴얼·서류·초안 패널 ──────────────────────────── */
  function renderDocsPane() {
    var o = state.out;
    var html = '<div class="pane-intro"><h2>④ 매뉴얼 · 제출서류 · 초안 문서</h2>' +
      '<p>인증별 단계별 매뉴얼, 제출서류 체크리스트(브라우저에 저장), 사업계획서·연구개발개요서 초안을 이 화면에서 만듭니다.</p></div>';

    html += '<div class="doc-tabs">' + o.cards.map(function (c) {
      return '<a class="btn sm" href="' + manualHref(c.cert) + '">📘 ' + esc(c.spec.name) + ' 매뉴얼</a>';
    }).join('') + '<a class="btn sm" href="' + manualHref(C.certifications.jobinv) + '">📘 직무발명보상제도 매뉴얼</a></div>';

    html += '<div class="sec"><div class="sec-h"><span class="n">1</span>제출서류 체크리스트 <span class="tag">체크 상태는 이 브라우저에 저장</span></div>' +
      '<div class="checklist-grid">' +
      ['dept', 'lab', 'venture', 'innobiz', 'mainbiz', 'jobinv'].map(function (k) {
        var name = k === 'dept' ? '연구개발전담부서' : k === 'lab' ? '기업부설연구소' : k === 'venture' ? '벤처기업확인' : k === 'innobiz' ? '이노비즈' : k === 'mainbiz' ? '메인비즈' : '직무발명보상제도';
        var body = OU ? OU.checklistFor(k) : '';
        if (!body) return '';
        return '<details class="doc-card" data-cert="' + k + '"><summary><b>' + name + '</b><span>서류 목록 펼치기</span></summary><div class="doc-body">' + body + '</div></details>';
      }).join('') + '</div></div>';

    html += '<div class="sec"><div class="sec-h"><span class="n">2</span>초안 문서 생성 <span class="tag">근거 없는 수치 없음 · 빈칸은 [확인 필요]</span></div>' +
      '<div class="doc-build"><label class="f"><span>문서 선택</span><select id="docType">' +
      '<option value="rd">연구개발개요서 (연구소·전담부서 신청)</option>' +
      '<option value="venture">벤처기업 사업계획서</option>' +
      '<option value="innobiz">이노비즈 기술사업계획서</option>' +
      '<option value="mainbiz">메인비즈 경영혁신 사업계획서</option>' +
      '</select></label><div class="actions"><button class="btn primary" id="btnDocBuild">초안 만들기</button>' +
      '<button class="btn" id="btnDocCopy">문서 복사</button><button class="btn ghost" id="btnDocPrint">문서 인쇄</button></div></div>' +
      '<div id="docOut" class="doc-out"></div></div>';

    $('#paneDocs').innerHTML = html;
    if (OU) OU.bindDoclists($('#paneDocs'));

    $('#docType').value = state.docType;
    $('#btnDocBuild').addEventListener('click', buildDoc);
    $('#docType').addEventListener('change', function () { state.docType = this.value; });
    $('#btnDocCopy').addEventListener('click', function () {
      var doc = D.build(state.docType, state.form, { now: state.form._now });
      copyText(D.toText(doc, state.form), this);
    });
    $('#btnDocPrint').addEventListener('click', function () {
      buildDoc();
      var host = $('#docOut');
      var w = window.open('', '_blank');
      if (!w) { alert('팝업이 차단되었습니다. 인쇄 대신 「문서 복사」를 이용해 주세요.'); return; }
      w.document.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>' + esc(D.build(state.docType, state.form, {}).title) + '</title>' +
        '<style>body{font-family:"Malgun Gothic",sans-serif;line-height:1.7;max-width:800px;margin:32px auto;padding:0 20px;color:#222}' +
        'h1{font-size:22px}h2{font-size:17px;margin-top:28px;border-bottom:1px solid #ddd;padding-bottom:6px}' +
        'h3{font-size:13px;color:#666;font-weight:500}p{margin:8px 0;font-size:13.5px}' +
        'table{border-collapse:collapse;width:100%;margin:10px 0}td,th{border:1px solid #ccc;padding:6px 8px;font-size:12.5px}' +
        '.meta{color:#666;font-size:12px;margin-bottom:20px}@media print{@page{size:A4;margin:18mm}}</style></head><body>' +
        host.innerHTML + '</body></html>');
      w.document.close();
      setTimeout(function () { w.print(); }, 300);
    });
    buildDoc();
  }

  function buildDoc() {
    var doc = D.build(state.docType, state.form, { now: state.form._now });
    var html = '<div class="doc-paper"><div class="doc-head"><span class="doc-brand">KbizLab</span>' +
      '<h3>' + esc(doc.title) + '</h3><div class="doc-sub">' + esc(doc.subtitle) + '</div>' +
      '<div class="doc-co">' + esc(state.form.companyName || '(회사명 미입력)') + '</div></div>';
    doc.sections.forEach(function (s) {
      html += '<h4>' + esc(s.h) + '</h4>';
      (s.ps || []).forEach(function (p) { html += '<p>' + esc(p) + '</p>'; });
      if (s.table) {
        html += '<table class="doc-table"><thead><tr>' + s.table.head.map(function (h) { return '<th>' + esc(h) + '</th>'; }).join('') + '</tr></thead><tbody>';
        s.table.rows.forEach(function (r) { html += '<tr>' + r.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>'; });
        html += '</tbody></table>';
      }
    });
    html += '<p class="doc-foot">※ [확인 필요] 항목은 대표님이 확인해 채워 주세요. 근거 없는 수치는 넣지 않았습니다. 근거: ' + esc(doc.law) + '</p></div>';
    $('#docOut').innerHTML = html;
  }

  /* ── 하단 기준 출처 ───────────────────────────────────── */
  function shortUrl(u) {
    try {
      var x = new URL(u);
      var p = x.pathname;
      try { p = decodeURIComponent(p); } catch (e) {}
      if (p.length > 46) p = p.slice(0, 46) + '…';
      return x.hostname.replace(/^www\./, '') + (p === '/' ? '' : p);
    } catch (e) { return String(u).slice(0, 60); }
  }
  function renderBasis() {
    var urls = [];
    Object.keys(C.certifications).forEach(function (k) {
      (C.certifications[k].sourceUrls || []).forEach(function (u) { if (urls.indexOf(u) < 0) urls.push(u); });
    });
    var html = '<h3>기준 출처 (인증 기준일 ' + esc(C.meta.asOf) + ')</h3><ul>' +
      urls.slice(0, 14).map(function (u) { return '<li><a href="' + esc(u) + '" target="_blank" rel="noopener" title="' + esc(u) + '">' + esc(shortUrl(u)) + '</a></li>'; }).join('') +
      '</ul><div class="disc-box">' +
      '· 요건 수치는 법령·고시 원문에서 확인한 값만 사용했습니다. 확인하지 못한 값은 넣지 않았습니다.<br>' +
      '· 이노비즈(1,000점)·메인비즈(1,000점) 배점표는 인증기관 원문 엑셀·한글 파일에서 추출했고, 합계를 원문 표기 총계와 대조했습니다.<br>' +
      '· 벤처기업 평가지표는 14개 지표 체계만 공개되어 있어 배점은 <b>원문 확인 필요</b>로 두었습니다.<br>' +
      '· 인증 심사는 기관의 서류심사·현장평가로 결정되며, 이 결과는 신청 가능성을 가늠하는 참고자료입니다.<br>' +
      '· 입력한 정보와 파일은 서버로 전송되지 않고 브라우저에서만 처리됩니다. 창을 닫으면 남지 않습니다.' +
      '</div>';
    $('#basisFoot').innerHTML = html;
  }

  /* ── 텍스트 복사 ──────────────────────────────────────── */
  function copyText(txt, btn) {
    var done = function () {
      if (!btn) return;
      var old = btn.textContent; btn.textContent = '✅ 복사되었습니다';
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(done, function () { fallbackCopy(txt, done); });
    else fallbackCopy(txt, done);
  }
  function fallbackCopy(text, done) {
    var ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.top = '-1000px';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch (e) { alert('복사에 실패했습니다. 인쇄 기능을 이용해 주세요.'); }
    document.body.removeChild(ta);
  }

  function buildText() {
    var o = state.out, f = state.form;
    var L = [];
    L.push('[KbizLab 기업 통합진단]');
    L.push('회사: ' + (f.companyName || '(미입력)') + (f.bizNo ? ' / ' + f.bizNo : ''));
    L.push('진단일: ' + f._now + ' (인증 기준 ' + C.meta.asOf + ')');
    L.push('');
    L.push('■ 5대 인증');
    o.cards.forEach(function (c) {
      L.push('- ' + c.spec.name + ': ' + STATUS[c.status].label + (c.rate !== null ? ' (요건 충족률 ' + c.rate + '%)' : ''));
      var gaps = c.res.items.filter(function (i) { return i.state !== 'full'; }).slice(0, 4);
      gaps.forEach(function (i) { L.push('    · ' + i.name + ': ' + i.current + ' / 기준 ' + i.need); });
    });
    L.push('- 직무발명보상제도(6th·별도): ' + STATUS[o.jobinv.status].label);
    L.push('');
    L.push('■ 비상장주식 평가');
    var v = o.val;
    L.push('  평가유형: ' + v.type.label);
    L.push('  부동산등 비율: ' + (v.realEstate.ratio === null ? '—' : v.realEstate.ratio.toFixed(1) + '%'));
    L.push('  1주당 순손익가치: ' + (v.netIncome.value === null ? '—' : Math.round(v.netIncome.value).toLocaleString('ko-KR') + '원'));
    L.push('  1주당 순자산가치: ' + (v.netAsset.perShare === null ? '—' : Math.round(v.netAsset.perShare).toLocaleString('ko-KR') + '원'));
    L.push('  1주당 평가액: ' + (v.price.perShare === null ? '—' : Number(v.price.perShare).toLocaleString('ko-KR') + '원'));
    L.push('  기업가치: ' + won(v.companyValue) + ' / 최대주주 지분가치: ' + won(v.ownerValue));
    L.push('');
    L.push('■ 승계 세액');
    if (o.succ.gift.ok) L.push('  증여세: ' + eok(o.succ.gift.taxWithLocal) + ' (과세표준 ' + eok(o.succ.gift.taxable) + ')');
    if (o.succ.inherit.ok) L.push('  상속세: ' + eok(o.succ.inherit.taxWithLocal));
    if (o.succ.bizInherit.applicable) L.push('  가업상속공제 적용: ' + eok(o.succ.bizInherit.taxWithLocal) + ' (절감 ' + eok(o.succ.bizInherit.savingWithLocal) + ')');
    o.succ.points.forEach(function (p) { L.push('  · ' + p); });
    L.push('');
    L.push('※ 인증 판정은 공개 요건·공식 배점표 기준의 사전점검이며, 주식평가·세액은 잠정 검산값입니다. 세무전문가 검산이 필요합니다.');
    L.push('KbizLab 강민수 기업성장연구소 · kbizlab.co.kr');
    return L.join('\n');
  }

  /* ── 전문 리포트(인쇄) ────────────────────────────────── */
  function buildPrint() {
    var o = state.out, f = state.form, v = o.val, s = o.succ;
    var today = new Date().toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' });
    var H = [];
    H.push('<div class="pr-cover">' +
      '<div class="pr-brand">KbizLab <span>강민수 기업성장연구소</span></div>' +
      '<div class="pr-eyebrow">기업 통합진단 리포트</div>' +
      '<h1>' + esc(f.companyName || '(회사명 미입력)') + '</h1>' +
      '<div class="pr-sub">5대 인증 갭 · 비상장주식 평가 · 가업승계 세액</div>' +
      '<div class="pr-meta"><div>사업자등록번호 <b>' + esc(f.bizNo || '—') + '</b></div><div>대표자 <b>' + esc(f.repName || '—') + '</b></div>' +
      '<div>작성일 <b>' + esc(today) + '</b></div><div>인증 기준일 <b>' + esc(C.meta.asOf) + '</b></div></div>' +
      '<div class="pr-note">본 리포트는 제공자료 기준의 <b>사전검토 자료</b>입니다. 최종 세무신고·거래 실행·인증 신청 전에는 세무전문가 검산과 최신 법령 확인이 필요합니다.</div>' +
      '<div class="pr-foot">kbizlab.co.kr · 010-8353-6477</div></div>');

    /* 요약 */
    H.push('<section class="pr-page"><h2>요약</h2>');
    var okN = o.cards.filter(function (c) { return c.status === 'ok'; }).length;
    var nearCert = o.cards.slice().sort(function (a, b) { return (b.rate || 0) - (a.rate || 0); })[0];
    H.push('<p class="pr-p">' + esc(f.companyName || '대상 기업') + '이 입력한 자료를 기준으로 ① 5대 인증 갭, ② 비상장주식 보충적 평가, ' +
      '③ 가업승계 세액을 한 번에 점검했습니다. 인증은 법령·고시 요건과 공식 배점표에 대조했고, 주식가치와 세액은 입력값으로 계산한 잠정 검산값입니다.</p>');
    H.push('<div class="pr-box"><b>핵심 결론</b><ol class="pr-ol">' +
      '<li>5대 인증 중 <b>' + okN + '개</b>가 판정 가능한 요건을 충족했습니다. 가장 가까운 인증은 <b>' +
      esc(nearCert ? nearCert.spec.name : '—') + '</b>(요건 충족률 ' + (nearCert && nearCert.rate !== null ? nearCert.rate + '%' : '—') + ')입니다.</li>' +
      '<li>' + (v.price.perShare === null
        ? '주식평가는 입력값이 부족해 <b>확인 필요</b>로 두었습니다.'
        : '1주당 평가액 <b>' + Number(v.price.perShare).toLocaleString('ko-KR') + '원</b>, 기업가치 <b>' + won(v.companyValue) +
          '</b>입니다(부동산등 비율 ' + (v.realEstate.ratio === null ? '—' : v.realEstate.ratio.toFixed(1) + '%') + ' → ' + esc(v.type.label) + ').') + '</li>' +
      '<li>' + (s.bizInherit.applicable
        ? '가업상속공제(한도 ' + eok(s.bizInherit.limit) + ')를 적용하면 상속세가 <b>' + eok(s.bizInherit.taxWithLocal) + '</b>입니다.' +
          ' 공제를 적용하지 않은 상속세 ' + eok(s.inherit.taxWithLocal) + '보다 <b>' + eok(s.bizInherit.savingWithLocal) + '</b>' +
          (s.gift.ok ? ', 같은 지분을 지금 증여할 때의 증여세 ' + eok(s.gift.taxWithLocal) + '보다 <b>' +
            eok(Math.max(0, s.gift.taxWithLocal - s.bizInherit.taxWithLocal)) + '</b>' : '') + ' 적게 부담합니다.'
        : '가업상속공제는 경영 10년 이상이어야 적용됩니다. 현재 ' + (s.bizInherit.years == null ? '확인 필요' : s.bizInherit.years + '년') + '입니다.') + '</li>' +
      '</ol></div>');
    H.push('<table class="pr-table"><thead><tr><th>항목</th><th>결과</th><th>비고</th></tr></thead><tbody>');
    o.cards.forEach(function (c) {
      H.push('<tr><td>' + esc(c.spec.name) + '</td><td><b>' + STATUS[c.status].label + '</b></td><td>' +
        (c.rate !== null ? '요건 충족률 ' + c.rate + '% · 확인 필요 ' + c.unknown + '건' : '') + '</td></tr>');
    });
    H.push('<tr><td>직무발명보상제도 (6th·별도)</td><td><b>' + STATUS[o.jobinv.status].label + '</b></td><td>비과세 연계 별도 항목</td></tr>');
    H.push('</tbody></table>');
    H.push('<table class="pr-table"><tbody>' +
      '<tr><td>1주당 평가액</td><td><b>' + (v.price.perShare === null ? '확인 필요' : Number(v.price.perShare).toLocaleString('ko-KR') + '원') + '</b></td></tr>' +
      '<tr><td>전체 기업가치</td><td>' + won(v.companyValue) + '</td></tr>' +
      '<tr><td>최대주주 지분가치</td><td>' + won(v.ownerValue) + '</td></tr>' +
      '<tr><td>증여세(지방세 포함)</td><td>' + (s.gift.ok ? eok(s.gift.taxWithLocal) : '확인 필요') + '</td></tr>' +
      '<tr><td>상속세(가업상속공제 적용)</td><td>' + (s.bizInherit.applicable ? eok(s.bizInherit.taxWithLocal) : (s.inherit.ok ? eok(s.inherit.taxWithLocal) : '확인 필요')) + '</td></tr>' +
      '</tbody></table>');
    H.push('</section>');

    /* Ⅰ 인증 */
    H.push('<section class="pr-page"><h2>Ⅰ. 5대 인증 갭 분석</h2>');
    o.cards.forEach(function (c) {
      H.push('<h3>' + c.spec.pos + '. ' + esc(c.spec.name) + ' — ' + STATUS[c.status].label + '</h3>');
      H.push('<p class="pr-p">' + esc(reasonOf(c)) + '</p>');
      var off = OU && OU.data && OU.data.certifications ? OU.data.certifications[c.spec.certKey === 'lab' ? '' : c.spec.certKey] : null;
      if (off && off.items) {
        H.push('<p class="pr-p small">공식 배점표: ' + off.items.length + '개 항목 ' + Number(off.totalPoints).toLocaleString('ko-KR') + '점 만점(원문 대조 ✓) · 출처 ' + esc(off.source.file.split('/').pop()) + '</p>');
      }
      var gaps = c.res.items.filter(function (i) { return i.state !== 'full'; });
      if (gaps.length) {
        H.push('<table class="pr-table"><thead><tr><th>부족 항목</th><th>현재</th><th>기준</th><th>보완 방법</th></tr></thead><tbody>');
        gaps.slice(0, 8).forEach(function (i) {
          H.push('<tr><td>' + esc(i.name) + '</td><td>' + esc(i.current) + '</td><td>' + esc(i.need) + '</td><td class="small">' + esc(i.howto || '') + '</td></tr>');
        });
        H.push('</tbody></table>');
      } else {
        H.push('<p class="pr-p small">부족 항목: 없음.</p>');
      }
    });
    H.push('<h3>6th — 직무발명보상제도 (별도)</h3><p class="pr-p">' + STATUS[o.jobinv.status].label + '. ' +
      '직무발명보상금은 연 700만원까지 비과세(소득세법 §12③어목, 시행령 §17의3①)이며 대표·지배주주와 친족은 제외됩니다.</p>');
    H.push('</section>');

    /* Ⅱ 평가 */
    H.push('<section class="pr-page"><h2>Ⅱ. 비상장주식 평가</h2>');
    H.push('<p class="pr-p">평가기준일 ' + esc(f.evalDate || '—') + ' · ' + esc(v.type.label) + ' · 부동산등 비율 ' +
      (v.realEstate.ratio === null ? '—' : v.realEstate.ratio.toFixed(1) + '%') + '</p>');
    H.push('<table class="pr-table"><tbody>' +
      '<tr><td>1주당 순손익가치</td><td>' + (v.netIncome.value === null ? '확인 필요' : Math.round(v.netIncome.value).toLocaleString('ko-KR') + '원') + '</td></tr>' +
      '<tr><td>1주당 순자산가치</td><td>' + (v.netAsset.perShare === null ? '확인 필요' : Math.round(v.netAsset.perShare).toLocaleString('ko-KR') + '원') + '</td></tr>' +
      '<tr><td>가중평균액</td><td>' + (v.weighted === null ? '—' : Math.round(v.weighted.value).toLocaleString('ko-KR') + '원') + '</td></tr>' +
      '<tr><td>하한</td><td>' + (v.floor === null ? '—' : Math.round(v.floor.value).toLocaleString('ko-KR') + '원') + (v.floor && v.floor.applied ? ' (적용)' : '') + '</td></tr>' +
      '<tr><td><b>1주당 평가액</b></td><td><b>' + (v.price.perShare === null ? '확인 필요' : Number(v.price.perShare).toLocaleString('ko-KR') + '원') + '</b></td></tr>' +
      '<tr><td>발행주식총수</td><td>' + (v.input.shares === null ? '—' : Number(v.input.shares).toLocaleString('ko-KR') + '주') + '</td></tr>' +
      '<tr><td>전체 기업가치</td><td>' + won(v.companyValue) + '</td></tr>' +
      '<tr><td>최대주주 지분가치</td><td>' + won(v.ownerValue) + '</td></tr>' +
      '</tbody></table>');
    if (v.type.band) H.push('<p class="pr-formula">' + esc(v.type.band.formula) + '<br><span>' + esc(v.type.band.law) + '</span></p>');
    H.push('<p class="pr-p small">순손익액은 재무제표상 당기순이익 기준 잠정값입니다. 실제 평가는 세무조정 후 순손익액(시행령 §56④)을 사용해야 합니다.</p>');
    H.push('</section>');

    /* Ⅲ 승계 */
    H.push('<section class="pr-page"><h2>Ⅲ. 가업승계 세액</h2>');
    H.push('<p class="pr-p">과세 대상 가액 ' + eok(s.estateValue) + (o.estateSource === 'owner' ? ' (최대주주 지분가치)' : ' (회사 전체 가치)') + '</p>');
    H.push('<table class="pr-table"><thead><tr><th>구분</th><th>과세표준</th><th>세액(지방세 포함)</th><th>비고</th></tr></thead><tbody>');
    if (s.gift.ok) H.push('<tr><td>증여세</td><td>' + eok(s.gift.taxable) + '</td><td><b>' + eok(s.gift.taxWithLocal) + '</b></td><td class="small">' + esc(s.gift.deduction.label) + ' 공제</td></tr>');
    if (s.inherit.ok) H.push('<tr><td>상속세</td><td>' + eok(s.inherit.taxable) + '</td><td><b>' + eok(s.inherit.taxWithLocal) + '</b></td><td class="small">공제 ' + eok(s.inherit.deductions.total) + '</td></tr>');
    if (s.bizInherit.applicable) H.push('<tr><td>상속세 + 가업상속공제</td><td>' + eok(s.bizInherit.taxable) + '</td><td><b>' + eok(s.bizInherit.taxWithLocal) + '</b></td><td class="small">절감 ' + eok(s.bizInherit.savingWithLocal) + '</td></tr>');
    if (s.giftSpecial.applicable) H.push('<tr><td>가업승계 증여특례</td><td>' + eok(s.giftSpecial.taxable) + '</td><td><b>' + eok(s.giftSpecial.taxWithLocal) + '</b></td><td class="small">10% 단일세율</td></tr>');
    H.push('</tbody></table>');
    H.push('<h3>절감 포인트</h3><ol class="pr-ol">' + s.points.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ol>');
    H.push('</section>');

    /* Ⅳ 근거 */
    H.push('<section class="pr-page"><h2>Ⅳ. 근거·법조문·필요서류</h2>');
    H.push('<table class="pr-table"><thead><tr><th>구분</th><th>근거</th></tr></thead><tbody>' +
      '<tr><td>비상장주식 평가</td><td>상속세 및 증여세법 §60·§63, 시행령 §54·§55·§56, 시행규칙 §17</td></tr>' +
      '<tr><td>증여·상속세</td><td>상증세법 §18·§19·§20·§21·§26·§53</td></tr>' +
      '<tr><td>가업상속공제</td><td>상증세법 §18의2② (경영 10/20/30년 → 300/400/600억)</td></tr>' +
      '<tr><td>가업승계 증여특례</td><td>조세특례제한법 §30의6</td></tr>' +
      '<tr><td>직무발명보상금 비과세</td><td>소득세법 §12③어목, 시행령 §17의3①·②</td></tr>' +
      o.cards.map(function (c) { return '<tr><td>' + esc(c.spec.name) + '</td><td class="small">' + esc(c.cert.law) + '</td></tr>'; }).join('') +
      '</tbody></table>');
    H.push('<h3>다음 단계</h3><ol class="pr-ol">' +
      '<li>부족 항목 중 점수 영향이 큰 항목부터 보완합니다(요건 점검표 참고).</li>' +
      '<li>제출서류 체크리스트로 서류를 준비하고, 발급일 기준(1개월 이내 등)을 확인합니다.</li>' +
      '<li>주식평가·세액은 부동산 감정가와 세무조정 순손익을 반영해 재검산합니다.</li>' +
      '</ol>');
    H.push('<div class="pr-disc">본 리포트는 KbizLab이 제공자료를 기준으로 작성한 사전검토 자료이며, 인증 결과·세액을 확정하지 않습니다. ' +
      '법령·고시는 개정될 수 있으므로 신청·신고 전 최신 기준을 확인하시기 바랍니다.</div>');
    H.push('<div class="pr-sign">KbizLab 강민수 기업성장연구소 · kbizlab.co.kr · 010-8353-6477</div>');
    H.push('</section>');

    $('#printDoc').innerHTML = H.join('');
  }

  /* ── 샘플 ─────────────────────────────────────────────── */
  var SAMPLE1 = {
    companyName: '(주)한빛정밀', bizNo: '123-45-67890', repName: '강민수', entityType: '법인',
    industry: 'machinery', industryText: '자동차부품 제조', openDate: '2015-03-02', sizeClass: '소기업',
    employees: 14, insured: 14, revenue: 3000000000, rndCost: 300000000, opIncome: 150000000,
    assets: 900000000, liabilities: 300000000, equity: 600000000, capital: 200000000, investedAmount: 0,
    labKind: 'institute', staffCount: 4, staffQualified: 4, labSpaceMode: 'ceiling', labSpaceArea: 66, patents: 4,
    founderType: 'none',
    evalDate: '2026-09-30', shares: 100000, netIncome0: 560000000, netIncome1: 480000000, netIncome2: 390000000,
    realEstateBook: '', realEstateValue: '', indirectRealEstate: '', noRealEstate: true, capRate: 10, repOwnPct: 62,
    successionYears: 11, giftDeduction: 'adultChild', children: 2, hasSpouse: 'yes', inheritExtra: 500000000,
    jobinvPaidAmount: 3000000, jobinvPaidCount: 5, jobinvTargetCount: 5
  };
  var SAMPLE2 = {
    companyName: '(주)서초타워', bizNo: '214-86-12345', repName: '강민수', entityType: '법인',
    industry: 'other', industryText: '부동산 임대', openDate: '2008-05-01', sizeClass: '중기업',
    employees: 8, insured: 8, revenue: 1200000000, rndCost: 0, opIncome: 300000000,
    assets: 12000000000, liabilities: 3000000000, equity: 9000000000, capital: 500000000, investedAmount: 0,
    labKind: 'none', staffCount: 0, staffQualified: 0, labSpaceMode: 'none', labSpaceArea: '', patents: 0,
    evalDate: '2026-09-30', shares: 500000, netIncome0: 400000000, netIncome1: 380000000, netIncome2: 350000000,
    realEstateBook: 7000000000, realEstateValue: 12000000000, indirectRealEstate: '', capRate: 10, repOwnPct: 80,
    successionYears: 18, giftDeduction: 'adultChild', children: 1, hasSpouse: 'yes', inheritExtra: ''
  };
  var SAMPLE_CHECKS = ['smeOk', 'excludedIndustryOk', 'cleanRecord', 'labLegalBuilding', 'labEquip',
    'labSupportStaff', 'creditGradeOk', 'bizPlan', 'productCompetitive', 'growthEvidence',
    'profitOk', 'jobinvRuleAssign', 'jobinvRuleReward', 'jobinvRuleCommittee',
    'jobinvConsult', 'jobinvNotice', 'jobinvCommittee'];

  function fillSample(sample, checks) {
    $$('input, select', formEl).forEach(function (el) {
      if (!el.name) return;
      if (el.type === 'checkbox') el.checked = false;
      else el.value = '';
    });
    Object.keys(sample).forEach(function (k) {
      var el = formEl.querySelector('[name="' + k + '"]');
      if (!el) return;
      el.value = sample[k] === null || sample[k] === undefined ? '' : sample[k];
      if (el.closest('.f.money')) updateConv(el);
    });
    if (checks) checks.forEach(function (k) {
      var el = formEl.querySelector('[name="' + k + '"]');
      if (el) el.checked = true;
    });
    if (sample.noRealEstate) {
      var cb = formEl.querySelector('[name="noRealEstate"]');
      if (cb) cb.checked = true;
    }
    state.profitManual = false;
  }

  /* ══ 크레탑360 PDF → 실시간 추출 → (스캔) OCR → 확인 후 반영 ══════════
     · 파싱·OCR은 js/cretop-pdf.js, 파서는 js/vendor/cretop-pdf.js(KBCretop)
     · 읽는 대로 표 한 줄씩 채우고, '폼에 반영'을 눌러야 값이 들어간다(자동 덮어쓰기 금지)
     · OCR로 읽은 값은 상태 '확인 필요'로 올리고, 틀릴 수 있다고 표시한다 */
  var CP = window.KB_CRETOP_PDF;
  var cpState = { rows: [], excluded: {}, busy: false, mode: '', done: false, isEmpty: false, startedAt: 0, rawText: '' };

  function cpMoney(v) { return won(v); }

  function cpFormValue(field) {
    if (!formEl) return null;
    var el = formEl.querySelector('[name="' + field + '"]');
    if (!el) return null;
    if (el.tagName === 'SELECT') return el.value || null;
    if (el.type === 'checkbox') return el.checked;
    return el.value === '' ? null : el.value;
  }

  function cpShowValue(f, v) {
    if (v == null || v === '') return '—';
    if (f && (f.kind === 'money')) return cpMoney(Number(v));
    if (f && f.kind === 'pct') return Number(v) + '%';
    return String(v);
  }

  function cpProg(pct, label) {
    var prog = $('#progCretop');
    if (!prog) return;
    prog.classList.remove('hidden');
    prog.querySelector('.bar').style.width = Math.max(2, Math.min(100, Math.round(pct * 100))) + '%';
    prog.querySelector('span').textContent = label;
  }

  function cpRender() {
    var out = $('#outCretopPdf');
    if (!out) return;
    var rows = cpState.rows;
    if (!rows.length) { out.innerHTML = ''; return; }
    var need = rows.filter(function (r) { return r.needsCheck; }).length;
    var core = rows.filter(function (r) { return (CP.CORE || []).indexOf(r.field) >= 0; }).length;
    var html = '<div class="cretop-sum">읽은 항목 <b>' + rows.length + '</b>개 · 핵심 ' + core + '/' + (CP.CORE ? CP.CORE.length : 8) +
      (need ? ' · <span class="need">확인 필요 ' + need + '건</span>' : '') +
      (cpState.mode === 'ocr' ? ' · <span class="ocr-tag">OCR 인식</span>' : '') + '</div>';
    html += '<div class="tbl-wrap"><table class="cretop-table"><thead><tr>' +
      '<th class="sel">반영</th><th>항목</th><th>추출값</th><th class="col-old">기존값</th><th>상태</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var old = cpFormValue(r.field);
      var changed = old != null && String(old) !== String(r.value);
      html += '<tr' + (r.isNew ? ' class="is-new"' : '') + ' data-row="' + esc(r.field) + '">' +
        '<td class="sel"><input type="checkbox" data-apply-row="' + esc(r.field) + '"' + (cpState.excluded[r.field] ? '' : ' checked') + '></td>' +
        '<td><b>' + esc(r.label) + '</b></td>' +
        '<td><b class="cp-new">' + esc(cpShowValue(r, r.value)) + '</b>' +
          '<div class="basis">p.' + (r.page || '—') + ' · ' + (r.method === 'ocr' ? 'OCR' : '텍스트') + '</div></td>' +
        '<td class="basis col-old">' + (old == null ? '<span class="cp-none">비어 있음</span>' : esc(cpShowValue(r, old)) + (changed ? ' <span class="cp-diff">→ 새 값</span>' : '')) + '</td>' +
        '<td>' + (r.needsCheck
          ? '<span class="conf-badge conf-low">확인 필요</span>'
          : '<span class="conf-badge conf-high">확인됨</span>') + '</td></tr>';
    });
    html += '</tbody></table></div>';
    html += '<div class="actions"><button class="btn primary" id="btnCretopApply"' + (cpState.busy ? ' disabled' : '') + '>폼에 반영하고 확인하기 →</button>' +
      '<button class="btn ghost" id="btnCretopReset">지우기</button></div>';
    var unitBad = rows.filter(function (r) { return r.unitSuspect; }).length;
    html += '<p class="hint">체크한 항목만 폼에 들어갑니다. 빈칸은 덮어쓰지 않습니다. OCR·확인 필요 값은 통합진단 전에 원본과 대조해 주세요.' +
      (unitBad ? ' <b>단위를 확인하지 못한 ' + unitBad + '개 값은 체크를 풀어 두었습니다.</b> 원본의 단위(천원·백만원)를 보고 직접 입력하세요.' : '') + '</p>';
    if (cpState.rawText) {
      html += '<details class="cp-raw"><summary>읽은 글자 보기(원문)</summary><pre>' + esc(cpState.rawText.slice(0, 3000)) + '</pre></details>';
    }
    out.innerHTML = html;
    out.querySelectorAll('[data-apply-row]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        cpState.userTouched = true;
        if (cb.checked) delete cpState.excluded[cb.dataset.applyRow];
        else cpState.excluded[cb.dataset.applyRow] = 1;
      });
    });
    var apply = $('#btnCretopApply');
    if (apply) apply.addEventListener('click', cpApply);
    var reset = $('#btnCretopReset');
    if (reset) reset.addEventListener('click', cpReset);
  }

  function cpReset() {
    cpState = { rows: [], excluded: {}, busy: false, mode: '', done: false, isEmpty: false, startedAt: 0, rawText: '' };
    var out = $('#outCretopPdf'); if (out) out.innerHTML = '';
    var note = $('#modeCretop'); if (note) { note.classList.add('hidden'); note.innerHTML = ''; }
    var prog = $('#progCretop'); if (prog) prog.classList.add('hidden');
    var inp = $('#fileCretop'); if (inp) inp.value = '';
  }

  function cpApply() {
    var picked = cpState.rows.filter(function (r) { return !cpState.excluded[r.field]; });
    if (!picked.length) { alert('반영할 항목을 하나 이상 체크해 주세요.'); return; }
    function srcOf(r) { return '크레탑360 PDF p.' + (r.page || '—') + ' · ' + (r.method === 'ocr' ? 'OCR' : '텍스트'); }
    /* 폼에는 숫자 그대로 넣고(setFields), 확인 표에는 단위를 붙여 보여 준다.
       (확인 표는 숫자를 금액 '원'으로 그리므로 '20만원'·'58원'처럼 잘못 보이지 않게) */
    var apply = picked.map(function (r) {
      return { field: r.field, label: r.label, value: r.value, source: srcOf(r), confidence: r.needsCheck ? 'low' : 'high' };
    });
    var touched = setFields(apply);
    state.extracted = picked.map(function (r) {
      var v = r.value;
      if (r.kind === 'int' && r.field === 'shares') v = Number(v).toLocaleString('ko-KR') + '주';
      else if (r.kind === 'int' && r.field === 'employees') v = Number(v).toLocaleString('ko-KR') + '명';
      else if (r.kind === 'pct') v = v + '%';
      return { field: r.field, label: r.label, value: v, source: srcOf(r), confidence: r.needsCheck ? 'low' : 'high' };
    });
    state.profitManual = false;
    renderConfirmTable();
    moveForm('formSlotConfirm');
    show('screen-confirm');
    if (touched[0]) setTimeout(function () { touched[0].focus(); }, 350);
  }

  function cpError(msg, detail) {
    var out = $('#outCretopPdf');
    if (!out) return;
    out.innerHTML = '<div class="ex-warn"><b>' + esc(msg) + '</b>' +
      (detail ? '<div class="basis" style="margin-top:4px">' + esc(detail) + '</div>' : '') +
      '</div><p class="hint">「직접 입력」으로 진행하셔도 진단 결과는 같습니다.</p>';
  }

  function bindCretopPdf() {
    var drop = $('#dropCretop'), input = $('#fileCretop');
    if (!drop || !input) return;
    if (!CP) { cpError('크레탑 PDF 모듈을 불러오지 못했습니다.'); return; }

    function pick(file) { if (file) run(file); }
    drop.addEventListener('click', function () { if (!cpState.busy) input.click(); });
    drop.addEventListener('dragover', function (e) { e.preventDefault(); drop.classList.add('is-over'); });
    drop.addEventListener('dragleave', function () { drop.classList.remove('is-over'); });
    drop.addEventListener('drop', function (e) {
      e.preventDefault(); drop.classList.remove('is-over');
      if (cpState.busy) return;
      if (e.dataTransfer.files && e.dataTransfer.files[0]) pick(e.dataTransfer.files[0]);
    });
    input.addEventListener('change', function () { if (input.files[0]) pick(input.files[0]); });

    function run(file) {
      cpReset();
      var chk = CP.validateFile(file);
      if (!chk.ok) { cpError('PDF를 읽을 수 없습니다.', chk.message); return; }
      cpState.busy = true; cpState.startedAt = Date.now();
      cpProg(0.03, 'PDF 확인 중…');
      var note = $('#modeCretop');
      CP.analyze(file, {
        onMode: function (mode) {
          cpState.mode = mode;
          if (note) {
            note.classList.remove('hidden');
            note.innerHTML = '<b>' + CP.OCR_NOTICE + '</b> <span>· ' + CP.OCR_ETA + '</span>';
          }
        },
        onProgress: function (p) {
          if (p.stage === 'ocr-prep') {
            cpProg(0.02, '글자인식(OCR) 준비 중… 엔진·언어데이터 내려받는 중');
          } else if (p.stage === 'text') {
            cpProg(p.pct, '텍스트 읽는 중… p.' + p.page + '/' + p.pages + ' (' + Math.round(p.pct * 100) + '%)');
          } else {
            var sub = Math.round((p.sub || 0) * 100);
            cpProg(p.pct, '글자인식(OCR) p.' + p.page + '/' + p.pages + ' · 인식 ' + sub + '%');
          }
        },
        onFields: function (fields, added) {
          var prev = {};
          cpState.rows.forEach(function (r) { prev[r.field] = r; });
          cpState.rows = fields.map(function (f) {
            var row = prev[f.field] || {};
            row.field = f.field; row.label = f.label; row.kind = f.kind; row.value = f.value;
            row.page = f.page || row.page; row.method = f.method || row.method;
            row.needsCheck = (f.method === 'ocr' || row.needsCheck);
            if (f.unitSuspect) row.unitSuspect = true;
            if (added && added.indexOf(f.field) >= 0) row.isNew = true;
            return row;
          });
          cpRender();
          /* 새로 잡힌 줄이 화면에 보이게 잠깐 강조한 뒤 표시를 지운다 */
          setTimeout(function () {
            cpState.rows.forEach(function (r) { r.isNew = false; });
            $$('#outCretopPdf tr.is-new').forEach(function (tr) { tr.classList.remove('is-new'); });
          }, 1400);
        }
      }).then(function (res) {
        cpState.busy = false; cpState.done = true;
        cpState.mode = res.mode;
        cpState.rawText = res.text || '';
        cpState.rows = (res.fields || []).map(function (f) {
          var row = null;
          cpState.rows.forEach(function (r) { if (r.field === f.field) row = r; });
          row = row || { field: f.field, label: f.label, kind: f.kind };
          row.value = f.value;
          row.page = f.page || row.page;
          row.method = f.method || (res.mode === 'ocr' ? 'ocr' : 'text');
          row.needsCheck = (row.method === 'ocr') || !!f.needsCheck;
          if (f.unitSuspect) row.unitSuspect = true;
          /* 단위를 잘못 읽은 것으로 보이는 값은 기본 반영 해제 — 1,000배 오류가 폼에 들어가지 않게 */
          if (f.unitSuspect && !cpState.userTouched) { cpState.excluded[row.field] = 1; }
          return row;
        });
        var sec = ((Date.now() - cpState.startedAt) / 1000);
        cpProg(1, '완료 · ' + res.readPages + '쪽 · ' + (res.mode === 'ocr' ? 'OCR' : '텍스트') + ' · ' + CP.fmtSec(sec));
        if (res.isEmpty) {
          cpState.rows = [];
          cpError('인식 실패 — 원본 확인 필요',
            '이 PDF에서 기업 정보를 하나도 찾지 못했습니다. 크레탑360 보고서가 맞는지, 스캔 상태가 너무 흐리지 않은지 확인해 주세요. 값을 추정해 채우지 않았습니다.');
          return;
        }
        cpRender();
        if (res.truncated) {
          var w0 = document.createElement('div');
          w0.className = 'ex-warn';
          w0.innerHTML = '⚠ ' + res.truncated + '쪽 PDF 중 앞 ' + res.readPages + '쪽만 읽었습니다(1회 20쪽 상한). 나머지 쪽은 PDF를 나눠 올려 주세요.';
          var host0 = $('#outCretopPdf');
          if (host0) host0.insertBefore(w0, host0.firstChild);
        }
        if (res.reasons && res.reasons.length) {
          var w = document.createElement('div');
          w.className = 'ex-warn';
          w.innerHTML = '⚠ ' + res.reasons.map(esc).join('<br>⚠ ') + '<br>표시된 값은 원본과 대조해 주세요.';
          var host = $('#outCretopPdf');
          if (host) host.insertBefore(w, host.firstChild);
        }
      }).catch(function (err) {
        cpState.busy = false;
        var prog = $('#progCretop'); if (prog) prog.classList.add('hidden');
        cpError('PDF를 읽지 못했습니다.', (err && err.message) || String(err));
      });
    }
  }

  /* ── 초기화 ───────────────────────────────────────────── */
  function init() {
    formEl = $('#formHost');
    moveForm('formSlotDirect');
    if (C && C.meta) {
      $('#tbAsOf').textContent = C.meta.asOf;
      $('#footAsOf').textContent = C.meta.asOf;
    }
    bindTabs();
    bindDrop('dropBiz', 'fileBiz', 'outBiz', 'progBiz');
    bindDrop('dropFin', 'fileFin', 'outFin', 'progFin');
    bindCretopPdf();

    $$('.f.money input').forEach(function (el) {
      el.addEventListener('input', function () { updateConv(el); });
    });
    var po = formEl.querySelector('[name="profitOk"]');
    if (po) po.addEventListener('change', function () { state.profitManual = true; });

    $('#btnDiagnose1').addEventListener('click', function () { moveForm('formSlotDirect'); runDiagnose(); });
    $('#btnDiagnose2').addEventListener('click', function () { moveForm('formSlotConfirm'); runDiagnose(); });
    $('#btnBack1').addEventListener('click', function () { moveForm('formSlotConfirm'); show('screen-input'); });
    $('#btnAgain').addEventListener('click', function () { moveForm('formSlotDirect'); show('screen-input'); });
    $('#btnSample1').addEventListener('click', function () { fillSample(SAMPLE1, SAMPLE_CHECKS); });
    $('#btnSample2').addEventListener('click', function () { fillSample(SAMPLE2, ['smeOk', 'excludedIndustryOk', 'cleanRecord', 'labLegalBuilding']); });

    $('#btnPrint').addEventListener('click', function () { buildPrint(); window.print(); });
    $('#btnCopy').addEventListener('click', function () { copyText(buildText(), this); });

    /* 인증 카드의 '링크 복사' (위임) */
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('.share-copy') : null;
      if (!btn) return;
      copyText(btn.getAttribute('data-share-url') || '', btn);
    });

    $('#btnCretop').addEventListener('click', function () {
      var txt = $('#cretopText').value.trim();
      if (!txt) { alert('크레탑360 결과 텍스트를 붙여넣어 주세요.'); return; }
      var r = P.fromCretop(txt);
      r.sourceLabel = '크레탑360 텍스트';
      renderExtract(r, $('#outCretop'));
    });

    if (window.pdfjsLib) {
      try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'js/vendor/pdf.worker.min.js'; } catch (e) {}
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
