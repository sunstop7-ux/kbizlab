/* ============================================================================
 * KbizLab 기업 통합진단 · 승계 세액 (succession.js)
 *  - 증여세·상속세: 상속세 및 증여세법 §26(세율)·§53(증여재산공제)·§19(배우자공제)·§21(일괄공제)
 *  - 가업상속공제: 상증세법 §18의2② (한도 300/400/600억) — cretop360 엔진의 succLimit 재사용
 *  - 가업승계 증여특례: 조세특례제한법 §30의6 (10억 공제, 10%/120억 초과 20%)
 *  - 모든 결과는 사전검토용 잠정값이다. 세무전문가 검산 전에는 확정값으로 쓰지 않는다.
 * ========================================================================== */
(function (root) {
  'use strict';

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/[,\s원%]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }
  function engine() {
    var E = root.CT_ENGINE;
    if (!E) throw new Error('CT_ENGINE(cretop360 engine)이 로드되지 않았습니다.');
    return E;
  }
  function taxOf(base) { return engine().giftTaxOf(base); }         // 누진세율(지방소득세 제외)
  function withLocal(t) { return t * 1.1; }                          // 지방소득세 10%
  function succLimit(y) { return engine().succLimit(y); }

  var GIFT_DEDUCTION = {
    adultChild: { label: '직계비속(성년)', amount: 5e7, law: '상증세법 §53①1' },
    minorChild: { label: '직계비속(미성년)', amount: 2e7, law: '상증세법 §53①1' },
    spouse: { label: '배우자', amount: 6e8, law: '상증세법 §53①2' },
    parent: { label: '직계존속', amount: 5e7, law: '상증세법 §53①3' },
    other: { label: '기타 친족', amount: 1e7, law: '상증세법 §53①4' },
    none: { label: '공제 없음', amount: 0, law: '-' }
  };

  /* 증여세 — 증여재산가액 - 증여재산공제 = 과세표준 (10년 합산은 별도 안내) */
  function gift(input) {
    var estate = num(input.giftValue);
    var dedKey = input.giftDeduction || 'adultChild';
    var ded = GIFT_DEDUCTION[dedKey] || GIFT_DEDUCTION.adultChild;
    if (estate === null) return { ok: false, missing: '증여할 주식가액' };
    var taxable = Math.max(0, estate - ded.amount);
    var tax = taxOf(taxable);
    return {
      ok: true,
      estate: estate,
      deduction: { key: dedKey, label: ded.label, amount: ded.amount, law: ded.law },
      taxable: taxable,
      tax: tax,
      taxWithLocal: withLocal(tax),
      effectiveRate: estate > 0 ? withLocal(tax) / estate : 0,
      law: '상증세법 §26(세율), §53(증여재산공제)',
      note: '동일인(직계존속 등)으로부터 10년 이내 증여재산은 합산해 과세합니다(상증세법 §47). 신고기한 내 신고 시 신고세액공제 3%가 별도로 있습니다(§69).'
    };
  }

  /* 상속세 — 일괄공제 5억(§21②) 또는 기초+인적공제(§18·§20), 배우자공제(§19) */
  function inherit(input) {
    var estate = num(input.inheritValue);
    if (estate === null) return { ok: false, missing: '상속재산가액' };
    var children = num(input.children); if (children === null) children = 0;
    var hasSpouse = input.hasSpouse === true;

    var lump = 5e8;
    var basic = 2e8;                                   // 기초공제 §18①
    var personal = 5e7 * children;                      // 자녀 1인 5천만(§20①1) — 미성년·장애인 공제는 미반영
    var baseDed = Math.max(lump, basic + personal);

    var spouseDed = 0;
    var spouseShare = 0;
    if (hasSpouse) {
      spouseShare = 1.5 / (1.5 + children);             // 법정상속분(배우자 1.5 : 자녀 각 1)
      spouseDed = Math.min(3e9, Math.max(5e8, estate * spouseShare));
      spouseDed = Math.min(estate, spouseDed);
    }
    var totalDed = Math.min(estate, baseDed + spouseDed);
    var taxable = Math.max(0, estate - totalDed);
    var tax = taxOf(taxable);
    return {
      ok: true,
      estate: estate,
      deductions: {
        lump: lump, basic: basic, personal: personal, base: baseDed,
        spouse: spouseDed, spouseShare: spouseShare, total: totalDed
      },
      taxable: taxable,
      tax: tax,
      taxWithLocal: withLocal(tax),
      effectiveRate: estate > 0 ? withLocal(tax) / estate : 0,
      law: '상증세법 §18·§19·§20·§21·§26',
      note: '배우자 법정상속분을 배우자 1.5 : 자녀 1로 단순 가정했습니다. 미성년자·장애인 공제, 금융재산공제, 사전증여 합산은 반영하지 않았습니다.'
    };
  }

  /* 가업상속공제 — 한도 300/400/600억 (경영 10/20/30년) */
  function bizInherit(input, inheritResult, plainTax) {
    var yrs = num(input.successionYears);
    if (yrs === null) return { ok: false, missing: '가업 경영기간' };
    var limit = succLimit(yrs);
    // 가업상속공제는 '가업상속재산'(주식 등)에만 적용된다 — 기타 상속재산은 공제 대상이 아니다
    var estate = num(input.bizValue !== undefined && input.bizValue !== null ? input.bizValue : input.inheritValue);
    var totalEstate = num(input.inheritValue);
    var sizeOk = input.smeOk !== false && input.midOk !== false;
    var applicable = yrs >= 10 && estate !== null && limit > 0;
    if (!applicable) {
      return {
        ok: true, applicable: false, years: yrs, limit: limit,
        reason: yrs < 10 ? '경영기간 10년 미만 — 가업상속공제 요건 미충족' : '상속재산가액 미입력',
        law: '상증세법 §18의2②'
      };
    }
    var deduct = Math.min(estate, limit);
    var baseDed = inheritResult && inheritResult.ok ? inheritResult.deductions.total : 0;
    var taxable = Math.max(0, (totalEstate === null ? estate : totalEstate) - baseDed - deduct);
    var tax = taxOf(taxable);
    return {
      ok: true, applicable: true, years: yrs, limit: limit, deduct: deduct,
      baseDeduction: baseDed, taxable: taxable, tax: tax, taxWithLocal: withLocal(tax),
      saving: plainTax === null || plainTax === undefined ? null : Math.max(0, plainTax - tax),
      savingWithLocal: plainTax === null || plainTax === undefined ? null : Math.max(0, withLocal(plainTax) - withLocal(tax)),
      sizeOk: sizeOk,
      law: '상증세법 §18의2② (2022-12-31 신설)',
      note: '중소·중견기업, 피상속인 10년 이상 계속 경영, 직전 3개 사업연도 평균 매출 5,000억원 미만, 사후관리 5년 요건이 있습니다.'
    };
  }

  /* 가업승계 증여특례 — (min(증여가액, 한도) - 10억) × 10%, 120억 초과분 20% */
  function giftSpecial(input) {
    var yrs = num(input.successionYears);
    var estate = num(input.giftValue);
    if (yrs === null || estate === null) return { ok: false, missing: '경영기간·증여가액' };
    var limit = succLimit(yrs);
    if (yrs < 10 || !limit) {
      return { ok: true, applicable: false, years: yrs, limit: 0, reason: '경영기간 10년 미만 — 특례 적용 불가', law: '조특법 §30의6' };
    }
    var amount = Math.min(estate, limit);
    var base = Math.max(0, amount - 1e9);
    var tax = base <= 12e9 ? base * 0.10 : 12e9 * 0.10 + (base - 12e9) * 0.20;
    return {
      ok: true, applicable: true, years: yrs, limit: limit, amount: amount,
      deduction: 1e9, taxable: base, tax: tax, taxWithLocal: withLocal(tax),
      effectiveRate: estate > 0 ? withLocal(tax) / estate : 0,
      law: '조세특례제한법 §30의6',
      note: '18세 이상 자녀, 부모(증여자) 60세 이상·10년 이상 경영, 증여 후 5년 사후관리(대표이사 취임·지분 유지) 요건이 있습니다.'
    };
  }

  function points(o) {
    var L = [];
    var g = o.gift, i = o.inherit, b = o.bizInherit, s = o.giftSpecial;
    if (g && g.ok && i && i.ok) {
      var diff = g.taxWithLocal - (b.applicable ? b.taxWithLocal : i.taxWithLocal);
      L.push('같은 지분가치 기준 — 증여세 ' + eok(g.taxWithLocal) + ' vs 상속세 ' +
        eok(b.applicable ? b.taxWithLocal : i.taxWithLocal) + (b.applicable ? '(가업상속공제 적용)' : '') +
        ' · 차이 ' + eok(Math.abs(diff)) + (diff > 0 ? ' (상속이 유리)' : ' (증여가 유리)'));
    }
    if (b && b.applicable) {
      L.push('가업상속공제 한도 ' + eok(b.limit) + ' (경영 ' + b.years + '년) — 지분가치 ' +
        eok(b.deduct) + ' 공제, 절감 ' + eok(b.savingWithLocal) + '.');
    } else if (b && b.years !== undefined && b.years !== null) {
      L.push('가업상속공제는 경영 10년 이상이어야 합니다. 현재 ' + b.years + '년 — ' +
        Math.max(0, 10 - b.years) + '년 더 필요합니다.');
    }
    if (s && s.applicable) {
      L.push('생전 증여 시 가업승계 증여특례(10% 단일세율) 세액 ' + eok(s.taxWithLocal) +
        ' — 한도 ' + eok(s.limit) + ', 5년 사후관리 조건.');
    }
    while (L.length < 3) {
      var extra = [
        '증여는 10년 합산 과세이므로, 이전 증여가 있으면 합산 과세표준으로 다시 계산해야 합니다.',
        '가업상속공제·증여특례는 5년 사후관리(대표이사 취임·지분 유지·고용 유지) 위반 시 세액이 추징됩니다.',
        '주식 평가액은 부동산 감정가·세무조정 순손익에 따라 달라지므로, 실행 전 평가 재검산이 필요합니다.'
      ];
      L.push(extra[L.length % extra.length]);
    }
    return L.slice(0, 3);
  }

  function eok(v) {
    if (v === null || v === undefined || isNaN(v)) return '—';
    var n = Number(v);
    if (Math.abs(n) >= 1e8) {
      var e = n / 1e8;
      return (Math.abs(e) >= 100 ? Math.round(e) : Math.round(e * 10) / 10).toLocaleString('ko-KR') + '억원';
    }
    return Math.round(n).toLocaleString('ko-KR') + '원';
  }

  function analyze(input) {
    var f = input || {};
    var g = gift(f);
    var i = inherit(f);
    var b = bizInherit(f, i, i.ok ? i.tax : null);
    var s = giftSpecial(f);
    return {
      ok: true,
      estateValue: num(f.giftValue),
      gift: g, inherit: i, bizInherit: b, giftSpecial: s,
      points: points({ gift: g, inherit: i, bizInherit: b, giftSpecial: s }),
      law: '상증세법 §18의2·§19·§21·§26·§53, 조특법 §30의6',
      disclaimer: '본 계산은 사전검토용 잠정값입니다. 최종 세무신고·거래 실행 전 세무전문가의 검산과 최신 법령 확인이 필요합니다.'
    };
  }

  root.KB_SUCCESSION = {
    analyze: analyze, gift: gift, inherit: inherit, bizInherit: bizInherit, giftSpecial: giftSpecial,
    GIFT_DEDUCTION: GIFT_DEDUCTION, succLimit: succLimit, eok: eok
  };
})(typeof window !== 'undefined' ? window : globalThis);
