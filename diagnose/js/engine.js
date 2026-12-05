/* ============================================================================
 * KbizLab 5대 인증 자가진단 · 채점 엔진 (engine.js)
 *  - 기준값(임계값)은 전부 기준데이터(criteria.js = docs/인증-신청-매뉴얼/기준데이터.json)에서 온다.
 *  - 가중치는 공개 배점이 있는 직무발명보상만 공식 배점, 나머지는 KbizLab 자체 가중치(화면 표시).
 *  - 서버 없이 브라우저에서만 계산한다. Node 테스트에서도 그대로 돌도록 window/globalThis 공용.
 * ========================================================================== */
(function (root) {
  'use strict';

  var LAB_REQ = { '소기업': 3, '중기업': 5, '중견기업': 7, '대기업': 10 };
  var DAY = 24 * 60 * 60 * 1000;

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/[,\s원%건명개]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }
  function yearsSince(openDate, now) {
    if (!openDate) return null;
    var d = new Date(openDate);
    if (isNaN(d.getTime())) return null;
    var ref = now ? new Date(now) : new Date();
    var y = (ref.getTime() - d.getTime()) / (365.2425 * DAY);
    return y < 0 ? 0 : y;
  }
  function won(v) {
    if (v === null || v === undefined) return '-';
    var n = Number(v);
    if (!isFinite(n)) return '-';
    if (Math.abs(n) >= 100000000) return (n / 100000000).toFixed(n % 100000000 === 0 ? 0 : 1) + '억원';
    if (Math.abs(n) >= 10000) return Math.round(n / 10000).toLocaleString('ko-KR') + '만원';
    return n.toLocaleString('ko-KR') + '원';
  }
  function pct(v) { return v === null || v === undefined ? '-' : (v * 100).toFixed(1) + '%'; }

  /* 기업 규모별 연구전담요원 기준 인원 */
  /* 연구전담요원 최소 인원 — 2026 업무편람 p.10 (영 §6①)
     연구소: 벤처 2 · 연구원·교원 창업기업 2 · 소기업 3(창업 3년까지 2) · 중기업 5(소→중 1년 유예 3)
              · 해외소재 연구소 5 · 중견 7 · 대기업 10 / 전담부서: 1 */
  function labRequired(form) {
    if (form.labKind === 'dept') return { n: 1, why: '연구개발전담부서는 기업규모와 관계없이 1명 이상' };
    if (form.overseasLab === true) return { n: 5, why: '해외소재 연구소는 기업규모와 관계없이 5명 이상' };
    if (form.isVentureConfirmed === true) return { n: 2, why: '벤처기업이 설립한 연구소는 2명 이상' };
    if (form.founderType === 'researcher') return { n: 2, why: '연구원·교원 창업기업이 설립한 연구소는 2명 이상' };
    var age = yearsSince(form.openDate, form._now);
    var size = form.sizeClass || '소기업';
    if (size === '소기업' && (age === null || age < 3)) {
      return { n: 2, why: '소기업 창업일부터 3년까지 2명 이상 — 자격을 갖춘 대표이사의 연구전담요원 겸직 허용(3년 경과 후 3명)' };
    }
    if (size === '중기업' && form.promotedFromSmall === true) return { n: 3, why: '소기업에서 중기업이 된 날부터 1년까지는 3명 이상' };
    var n = LAB_REQ[size] != null ? LAB_REQ[size] : 10;
    return { n: n, why: size + ' 기준 ' + n + '명 이상' };
  }

  /* 분리구역(칸막이·이격, 별도 출입문 없이 50㎡ 이하) 허용 대상 — 규칙 §2②1
     중기업·소기업·연구원·교원 창업기업·벤처기업의 연구소 및 전담부서
     + 출판·영상·방송통신 및 정보서비스 분야 중 정보서비스·SW개발공급 업종 대기업·중견기업의 '전담부서'(연구소 제외) */
  function partitionEligible(form) {
    var size = form.sizeClass || '소기업';
    if (size === '소기업' || size === '중기업') return true;
    if (form.isVentureConfirmed === true) return true;
    if (form.founderType === 'researcher') return true;
    if (form.labKind === 'dept' && (size === '대기업' || size === '중견기업') && form.serviceIndustry === true) return true;
    return false;
  }

  /* 업종 키 → 벤처 연구개발비 비율표 행 */
  function rndTarget(cert, form) {
    var tbl = cert.industryRndTable;
    if (!tbl) return null;
    var key = form.industry || 'other';
    var row = null;
    for (var i = 0; i < tbl.rows.length; i++) if (tbl.rows[i].key === key) row = tbl.rows[i];
    if (!row) row = tbl.rows[tbl.rows.length - 1];
    var rev = num(form.revenue);
    var idx = 2;
    if (rev === null) idx = 0;
    else if (rev < tbl.brackets[0].max) idx = 0;
    else if (rev < tbl.brackets[1].max) idx = 1;
    return { row: row, idx: idx, rate: row.r[idx], bracket: tbl.brackets[idx].label };
  }

  /* 중소기업 규모 자동 추정(참고) — 업종별 매출·자산 상한 */
  function smeEstimate(form) {
    var rev = num(form.revenue), assets = num(form.assets);
    var manu = ['manufacturing', 'machinery', 'computer', 'electric', 'pharma', 'medical', 'bio'];
    var limit = manu.indexOf(form.industry) >= 0 ? 150000000000 : 100000000000;
    if (rev === null) return { ok: null, reason: '매출액을 입력하면 중소기업 규모를 자동으로 가늠해 볼 수 있습니다.' };
    if (rev > limit) return { ok: false, reason: '매출 ' + won(rev) + ' — 이 업종 중소기업 상한(약 ' + won(limit) + ')을 넘습니다. 중소기업 확인서로 확인하세요.' };
    if (assets !== null && assets > 500000000000) return { ok: false, reason: '자산총계 ' + won(assets) + ' — 중소기업 자산 상한(5,000억원)을 넘습니다.' };
    return { ok: true, reason: '입력값 기준으로는 중소기업 범위 안으로 보입니다(참고 추정 — 중소기업 확인서로 최종 확인).' };
  }

  function stateOf(frac, partial) {
    if (frac >= 0.999) return 'full';
    if (partial && frac >= 0.8) return 'partial';
    return 'miss';
  }

  /* 항목 하나 채점 → {frac, state, current, need, note} */
  function judgeItem(item, form, cert) {
    var f = form, v, need, frac, note = '';
    switch (item.kind) {
      case 'bool': {
        v = f[item.field];
        if (v === undefined || v === null || v === '') return { frac: 0, state: 'miss', current: '미입력', need: '예/아니오', missing: true };
        return { frac: v ? 1 : 0, state: v ? 'full' : 'miss', current: v ? '예' : '아니오', need: '예' };
      }
      case 'gte': {
        v = num(f[item.field]);
        if (v === null) return { frac: 0, state: 'miss', current: '미입력', need: '≥ ' + (item.unit === '원' ? won(item.th) : item.th + (item.unit || '')), missing: true };
        var unit = item.unit || '';
        frac = item.th === 0 ? 1 : v / item.th;
        need = '≥ ' + (unit === '원' ? won(item.th) : item.th + ' ' + unit);
        return { frac: Math.min(1, frac), state: stateOf(frac, item.partial && item.th > 1), current: unit === '원' ? won(v) : v + ' ' + unit, need: need };
      }
      case 'age': {
        var age = yearsSince(f.openDate, f._now);
        if (age === null) return { frac: 0, state: 'miss', current: '미입력', need: item.th + '년 이상', missing: true };
        return { frac: Math.min(1, age / item.th), state: age >= item.th ? 'full' : 'miss', current: age.toFixed(1) + '년', need: item.th + '년 이상' };
      }
      case 'labStaff': {
        var count = num(f.staffCount);
        var req = labRequired(f);
        var ceoAdded = false;
        if (count !== null && f.repCeoCounted === true) { count = count + 1; ceoAdded = true; }
        if (count === null) return { frac: 0, state: 'miss', current: '미입력', need: req.n + '명 이상', missing: true, note: req.why };
        return { frac: Math.min(1, count / req.n), state: count >= req.n ? 'full' : (count >= req.n - 1 ? 'partial' : 'miss'),
                 current: count + '명' + (ceoAdded ? '(대표이사 포함)' : ''), need: req.n + '명 이상', note: req.why };
      }
      case 'labQualified': {
        var qc = num(f.staffQualified);
        var req2 = labRequired(f);
        if (qc === null) return { frac: 0, state: 'miss', current: '미입력', need: req2.n + '명 이상', missing: true };
        return { frac: Math.min(1, qc / req2.n), state: qc >= req2.n ? 'full' : (qc >= req2.n - 1 ? 'partial' : 'miss'),
                 current: qc + '명', need: '자격 충족 ' + req2.n + '명 이상' };
      }
      case 'labSpace': {
        var own = f.labSpaceOwn, door = f.labSpaceDoor, area = num(f.labSpaceArea);
        var mode = f.labSpaceMode || (door ? 'ceiling' : (own ? 'partition' : 'none'));
        var ok50 = partitionEligible(f);
        if (own === undefined || own === null) return { frac: 0, state: 'miss', current: '미입력', need: '독립 공간', missing: true };
        if (mode === 'none' || own === false) return { frac: 0, state: 'miss', current: '전용 공간 없음', need: '독립 공간 + 별도 출입문' };
        if (mode === 'ceiling') return { frac: 1, state: 'full', current: '독립공간(바닥~천장 벽체 + 별도 출입문)', need: '고정 벽체 + 별도 출입문' };
        if (mode === '2m') return { frac: 1, state: 'full', current: '바닥 2m 이상 벽체(고정·이동 포함) + 별도 출입문', need: '바닥에서 2m 이상 벽체 + 별도 출입문' } ;
        // 분리구역: 별도 출입문 없이 칸막이·책장·이격으로 구분한 50㎡ 이하
        if (area !== null && area <= 50 && ok50) return { frac: 1, state: 'full', current: '분리구역(' + area + '㎡, 칸막이)', need: '50㎡ 이하 · 허용 대상' };
        if (!ok50) return { frac: 0, state: 'miss', current: '분리구역(칸막이)', need: '고정 벽체 + 별도 출입문',
                 note: '분리구역(50㎡ 이하)은 소기업·중기업·연구원·교원 창업기업·벤처기업의 연구소·전담부서와, 정보서비스·SW업종 대기업·중견기업의 전담부서만 인정됩니다(규칙 §2②1).' };
        if (area !== null && area > 50) return { frac: 0, state: 'miss', current: '분리구역(' + area + '㎡)', need: '분리구역은 50㎡ 이하',
                 note: '50㎡를 넘으면 고정 벽체(또는 바닥 2m 이상 벽체)와 별도 출입문이 필요합니다.' };
        return { frac: 0, state: 'miss', current: '분리구역(면적 미입력)', need: '50㎡ 이하 여부 확인', missing: true };
      }
      case 'ventureRndRatio': {
        var rev = num(f.revenue), rnd = num(f.rndCost);
        var age2 = yearsSince(f.openDate, f._now);
        if (age2 !== null && age2 < 3) return { frac: 1, state: 'full', current: '창업 3년 미만 — 비율 기준 미적용', need: '창업 3년 미만은 비율 기준 면제' };
        if (rev === null || rnd === null) return { frac: 0, state: 'miss', current: '미입력', need: '매출·연구개발비 입력', missing: true };
        if (rev <= 0) return { frac: 0, state: 'miss', current: '매출 0원', need: '매출 발생 필요' };
        var t = rndTarget(cert, f);
        var rate = rnd / rev;
        return { frac: Math.min(1, rate / t.rate), state: stateOf(rate / t.rate, true),
                 current: pct(rate), need: '≥ ' + pct(t.rate) + ' (' + t.row.label + ' · ' + t.bracket + ')' };
      }
      case 'ventureInvestRatio': {
        var inv = num(f.investedAmount), cap = num(f.capital);
        if (inv === null || cap === null) return { frac: 0, state: 'miss', current: '미입력', need: '투자금액·자본금 입력', missing: true };
        if (cap <= 0) return { frac: 0, state: 'miss', current: '자본금 0원 이하', need: '≥ 자본금의 10%' };
        var ir = inv / cap;
        return { frac: Math.min(1, ir / 0.1), state: stateOf(ir / 0.1, true), current: pct(ir), need: '≥ 10% (자본금 대비)' };
      }
      case 'rndRatio': {
        var r2 = num(f.revenue), d2 = num(f.rndCost);
        if (r2 === null || d2 === null || r2 <= 0) return { frac: 0, state: 'miss', current: '미입력', need: '≥ ' + pct(item.th), missing: true };
        var rr = d2 / r2;
        return { frac: Math.min(1, rr / item.th), state: stateOf(rr / item.th, item.partial), current: pct(rr), need: '≥ ' + pct(item.th) };
      }
      case 'debtRatio': {
        var eq = num(f.equity), li = num(f.liabilities);
        if (eq === null || li === null) return { frac: 0, state: 'miss', current: '미입력', need: '≤ ' + item.th + '%', missing: true };
        if (eq <= 0) return { frac: 0, state: 'miss', current: '자본잠식', need: '≤ ' + item.th + '%' };
        var dr = li / eq * 100;
        var ratio = dr <= item.th ? 1 : item.th / dr;
        return { frac: Math.min(1, ratio), state: dr <= item.th ? 'full' : (item.partial && dr <= item.th * 1.25 ? 'partial' : 'miss'),
                 current: dr.toFixed(0) + '%', need: '≤ ' + item.th + '%' };
      }
      case 'notInsolvent': {
        var eq2 = num(f.equity);
        if (eq2 === null) return { frac: 0, state: 'miss', current: '미입력', need: '자본총계 > 0', missing: true };
        return { frac: eq2 > 0 ? 1 : 0, state: eq2 > 0 ? 'full' : 'miss', current: won(eq2), need: '> 0' };
      }
      case 'sme': {
        var sm = f.smeOk;
        if (sm === undefined || sm === null) return { frac: 0, state: 'miss', current: '미입력', need: '중소기업', missing: true };
        return { frac: sm ? 1 : 0, state: sm ? 'full' : 'miss', current: sm ? '중소기업' : '중소기업 아님', need: '중소기업' };
      }
      case 'smeOrMid': {
        if (f.smeOk === undefined && f.midOk === undefined) return { frac: 0, state: 'miss', current: '미입력', need: '중소·중견기업', missing: true };
        var ok = f.smeOk === true || f.midOk === true;
        return { frac: ok ? 1 : 0, state: ok ? 'full' : 'miss', current: ok ? (f.smeOk ? '중소기업' : '중견기업') : '해당 없음', need: '중소·중견기업' };
      }
      case 'patentsAny': {
        var p = num(f.patents);
        if (p === null) return { frac: 0, state: 'miss', current: '미입력', need: '1건 이상', missing: true };
        return { frac: Math.min(1, p / 3), state: p >= 3 ? 'full' : (p >= 1 ? 'partial' : 'miss'), current: p + '건', need: '3건 이상 권장' };
      }
      case 'selfEval': {
        var subs = item.subs || [], yes = 0, miss = false;
        subs.forEach(function (s) {
          if (f[s.id] === undefined || f[s.id] === null) miss = true;
          else if (f[s.id]) yes++;
        });
        frac = subs.length ? yes / subs.length : 0;
        return { frac: frac, state: stateOf(frac, true), current: yes + '/' + subs.length + ' 준비',
                 need: subs.length + '개 모두 준비', missing: miss && yes === 0 };
      }
      case 'jobinvRate': {
        var pc = num(f.jobinvPaidCount), tc = num(f.jobinvTargetCount);
        if (pc === null || tc === null || tc <= 0) {
          var paid = num(f.jobinvPaidAmount);
          if (paid !== null && paid > 0) return { frac: 0.8, state: 'partial', current: '보상 실적 있음(보상률 미입력)', need: '보상률 100%에 가까울수록 유리' };
          return { frac: 0, state: 'miss', current: '미입력', need: '보상건수·대상건수 입력', missing: true };
        }
        var rt = Math.min(1, pc / tc);
        return { frac: rt, state: stateOf(rt, true), current: pct(rt) + ' (' + pc + '/' + tc + '건)', need: '100%에 가까울수록 유리' };
      }
      default:
        return { frac: 0, state: 'miss', current: '-', need: '-', missing: true };
    }
  }

  function scoreItems(items, form, cert) {
    var out = [], earned = 0, total = 0;
    items.forEach(function (it) {
      var j = judgeItem(it, form, cert);
      var gain = it.weight * j.frac;
      earned += gain; total += it.weight;
      out.push({
        id: it.id, name: it.name, weight: it.weight, earned: Math.round(gain * 10) / 10,
        state: j.state, current: j.current, need: j.need, note: j.note || '', missing: !!j.missing,
        law: it.law, basis: it.basis, howto: it.howto, priority: it.priority || 3
      });
    });
    return { score: total ? Math.round(earned / total * 100) : 0, items: out };
  }

  function gradeOf(score, scale) {
    if (score >= scale.A) return 'A';
    if (score >= scale.B) return 'B';
    if (score >= scale.C) return 'C';
    return 'D';
  }

  function judgeGates(gates, form, cert) {
    return (gates || []).map(function (g) {
      var j = judgeItem(g, form, cert);
      return { id: g.id, name: g.name, ok: j.state === 'full', current: j.current, need: j.need, law: g.law, failMsg: g.failMsg, missing: !!j.missing };
    });
  }

  function diagnoseCert(cert, form, scale) {
    var gates = judgeGates(cert.gates, form, cert);
    var gateFail = gates.filter(function (g) { return !g.ok; });
    var res = { key: cert.key, name: cert.name, shortName: cert.shortName, position: cert.position,
                gates: gates, gateFail: gateFail, officialScore: cert.key === 'jobinv' };

    var primary;
    if (cert.variants && cert.variants.length) {
      var variants = cert.variants.map(function (v) {
        var r = scoreItems(v.items, form, cert);
        return { key: v.key, name: v.name, note: v.note, score: r.score, items: r.items };
      });
      variants.sort(function (a, b) { return b.score - a.score; });
      res.variants = variants;
      primary = variants[0];
      res.recommendedVariant = primary.name;
    } else {
      primary = scoreItems(cert.items, form, cert);
    }
    res.score = primary.score;
    res.items = primary.items;

    // 상태 판정
    var readyIds = cert.readyRule || [];
    var readyFull = readyIds.every(function (id) {
      var it = res.items.filter(function (x) { return x.id === id; })[0];
      return it && it.state === 'full';
    });
    if (gateFail.length) {
      res.status = '요건 미달'; res.statusKey = 'blocked';
      res.statusReason = gateFail.map(function (g) { return g.failMsg || g.name; }).join(' ');
    } else if (res.score >= 70 && (readyIds.length === 0 || readyFull)) {
      res.status = '신청 가능'; res.statusKey = 'ready';
      res.statusReason = cert.key === 'jobinv' ? '평가 70점 이상이면 인증 기준을 넘습니다(심의위원회 판정).' : '핵심 요건을 갖추고 예상 점수가 기준을 넘습니다.';
    } else if (res.score >= 50) {
      res.status = '보완 후 신청'; res.statusKey = 'partial';
      res.statusReason = readyIds.length && !readyFull ? '핵심 요건 일부가 아직 비어 있습니다.' : '점수를 70점 이상으로 올리면 신청 가능성이 높아집니다.';
    } else {
      res.status = '기반 준비 필요'; res.statusKey = 'low';
      res.statusReason = '기본 요건부터 순서대로 채워야 합니다.';
    }
    res.grade = gradeOf(res.score, scale);
    res.gradeLabel = scale.labels[res.grade];
    res.fixes = res.items.filter(function (i) { return i.state !== 'full'; })
      .sort(function (a, b) { return (b.weight * (4 - Math.min(3, b.priority))) - (a.weight * (4 - Math.min(3, a.priority))); })
      .slice(0, 5);
    return res;
  }

  function diagnose(criteriaDoc, form) {
    var scale = criteriaDoc.scale;
    var f = Object.assign({}, form);
    if (!f._now) f._now = new Date().toISOString().slice(0, 10);
    var order = ['lab', 'venture', 'innobiz', 'mainbiz', 'jobinv'];
    var certs = order.map(function (k) { return criteriaDoc.certifications[k]; }).filter(Boolean);
    var results = certs.map(function (c) { return diagnoseCert(c, f, scale); });
    results.sort(function (a, b) { return a.position - b.position; });
    var ready = results.filter(function (r) { return r.statusKey === 'ready'; });
    return {
      form: f,
      smeHint: smeEstimate(f),
      rndTarget: rndTarget(certs[1], f),
      results: results,
      readyKeys: ready.map(function (r) { return r.key; }),
      readyNames: ready.map(function (r) { return r.name; }),
      bestKey: results.slice().sort(function (a, b) { return b.score - a.score; })[0].key,
      asOf: criteriaDoc.meta.asOf
    };
  }

  root.KBIZ_ENGINE = { diagnose: diagnose, gradeOf: gradeOf, judgeItem: judgeItem, labRequired: labRequired,
                       smeEstimate: smeEstimate, num: num, won: won, pct: pct, yearsSince: yearsSince };
})(typeof window !== 'undefined' ? window : globalThis);
