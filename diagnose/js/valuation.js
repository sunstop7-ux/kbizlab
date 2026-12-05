/* ============================================================================
 * KbizLab 기업 통합진단 · 비상장주식 평가 (valuation.js)
 *  - 산식: 상속세 및 증여세법 §63①, 시행령 §54①·②·④, §55①, §56①
 *  - 지침: work/cert-valuation-dropbox/gpts/06-valuation-succession/.../SKILL.md §5
 *  - 확인되지 않은 값은 만들지 않는다. 계산 불가면 missing[] 에 이유를 남긴다.
 *  - 순수 계산 모듈(DOM 없음) — 브라우저와 node 테스트에서 같이 쓴다.
 * ========================================================================== */
(function (root) {
  'use strict';

  var CAP_RATE_DEFAULT = 0.10;   // 순손익가치환원율 (상증세법 시행규칙 §17 — 연 10%)
  var FLOOR_RATE = 0.80;         // 순자산가치 80% 하한 (시행령 §54① 단서)

  function num(v) {
    if (v === null || v === undefined || v === '') return null;
    if (typeof v === 'number') return isFinite(v) ? v : null;
    var s = String(v).replace(/[,\s원%]/g, '');
    if (s === '') return null;
    var n = Number(s);
    return isFinite(n) ? n : null;
  }
  function floor0(v) { return Math.max(0, Math.floor(v + 1e-9)); }
  function yearsBetween(from, to) {
    if (!from) return null;
    var a = new Date(from), b = to ? new Date(to) : new Date();
    if (isNaN(a.getTime()) || isNaN(b.getTime())) return null;
    return (b.getTime() - a.getTime()) / (365.2425 * 24 * 3600 * 1000);
  }

  /* 부동산등 비율 → 적용 산식 구간 */
  function bandOf(ratioPct) {
    if (ratioPct === null || ratioPct === undefined) return null;
    if (ratioPct >= 80) return 'over80';
    if (ratioPct >= 50) return 'over50';
    return 'general';
  }

  var BAND = {
    general: { code: 'general', label: '일반법인 (부동산등 50% 미만)', wNI: 3, wNA: 2, floorRate: FLOOR_RATE,
      formula: 'Max{(순손익가치×3 + 순자산가치×2) ÷ 5, 순자산가치×80%}',
      law: '상증세법 시행령 §54① 본문·단서' },
    over50: { code: 'over50', label: '부동산과다보유법인 (부동산등 50% 이상 80% 미만)', wNI: 2, wNA: 3, floorRate: FLOOR_RATE,
      formula: 'Max{(순손익가치×2 + 순자산가치×3) ÷ 5, 순자산가치×80%}',
      law: '상증세법 시행령 §54① (부동산과다보유법인 2:3)' },
    over80: { code: 'over80', label: '부동산등 80% 이상 법인', wNI: 2, wNA: 3, floorRate: 1.0,
      formula: 'Max{(순손익가치×2 + 순자산가치×3) ÷ 5, 순자산가치}',
      law: '상증세법 시행령 §54④3호 (가중평균액이 순자산가치보다 낮으면 순자산가치)' }
  };

  /* 1주당 순손익액 3개년 가중평균 — {최근×3 + 전기×2 + 전전기×1} ÷ 6 (시행령 §56①) */
  function weightedNetIncome(perShare) {
    var p = perShare || [];
    var missing = [];
    for (var i = 0; i < 3; i++) if (num(p[i]) === null) missing.push(i);
    if (missing.length) return { ok: false, missing: missing };
    var raw = (num(p[0]) * 3 + num(p[1]) * 2 + num(p[2]) * 1) / 6;
    return {
      ok: true,
      raw: raw,
      value: Math.max(0, raw),          // 음수이면 0으로 본다 (시행령 §56① 후단)
      clamped: raw < 0,
      formula: '(' + num(p[0]).toLocaleString('ko-KR') + '×3 + ' + num(p[1]).toLocaleString('ko-KR') + '×2 + ' +
        num(p[2]).toLocaleString('ko-KR') + '×1) ÷ 6'
    };
  }

  /* ── 평가 본체 ─────────────────────────────────────────────────────────── */
  function evaluate(input) {
    var f = input || {};
    var missing = [], notes = [], warnings = [];
    var shares = num(f.shares);
    if (shares === null || shares <= 0) missing.push({ key: 'shares', label: '발행주식총수' });

    var equity = num(f.equity);
    if (equity === null) missing.push({ key: 'equity', label: '자본총계(순자산 장부가)' });

    var assets = num(f.assets);
    if (assets === null || assets <= 0) missing.push({ key: 'assets', label: '자산총계' });

    var reBook = num(f.realEstateBook);
    if (reBook === null && f.noRealEstate === true) reBook = 0;
    var reValue = num(f.realEstateValue);
    var indirect = num(f.indirectRealEstate);
    if (indirect === null) indirect = 0;
    if (reBook === null && reValue === null) {
      missing.push({ key: 'realEstate', label: '부동산등 가액(없으면 「부동산 없음」 선택)' });
    }

    var capRate = num(f.capRate);
    if (capRate === null) capRate = CAP_RATE_DEFAULT;
    if (capRate > 1) capRate = capRate / 100;           // 10 → 0.10
    if (!(capRate > 0)) { missing.push({ key: 'capRate', label: '순손익가치환원율' }); capRate = CAP_RATE_DEFAULT; }

    var years = yearsBetween(f.openDate, f.evalDate);
    var under3 = years !== null && years < 3;

    // 순자산가액 — 장부가 기준, 부동산 평가액이 있으면 그 차액만 조정 (시행령 §55① 잠정)
    var reUsed = reValue !== null ? reValue : reBook;
    var reAdjust = (reValue !== null && reBook !== null) ? (reValue - reBook) : 0;
    var netAssetValue = equity === null ? null : Math.max(0, equity + reAdjust);
    var nav = (netAssetValue !== null && shares) ? netAssetValue / shares : null;

    // 부동산등 비율 = (부동산등 가액 + 간접보유) ÷ 자산총액
    var reTotal = (reUsed === null ? null : reUsed + indirect);
    var ratio = (reTotal !== null && assets) ? (reTotal / assets * 100) : null;
    var band = bandOf(ratio);

    // 순손익가치
    var netIncomes = f.netIncomes || [];
    var perShare = netIncomes.map(function (v) {
      var n = num(v);
      return (n === null || !shares) ? null : n / shares;
    });
    var wni = weightedNetIncome(perShare);
    var niv = null;
    if (wni.ok) niv = wni.value / capRate;

    var market = f.market || {};
    var marketPer = num(market.perShare);

    // 시가 우선 (상증세법 §60①·②, §63①)
    var priceSource = 'supplementary';
    var price = null, basis = '';

    if (market.exists === true && marketPer !== null && marketPer > 0) {
      priceSource = 'market';
      price = marketPer;
      basis = '시가(평가기준일 전후 매매사례·감정가액 등) — 보충적 평가방법보다 우선합니다(상증세법 §60②, §63①).';
      if (market.trade === false) {
        notes.push('최근 거래사례가 확인되지 않았습니다. 시가로 인정되는 감정가액·매매사례가 있는지 확인이 필요합니다.');
      }
      if (market.relatedParty === true) {
        notes.push('특수관계자 간 거래입니다. 특수관계자 거래는 시가로 인정되지 않을 수 있어 보충적 평가방법을 함께 검토해야 합니다(상증세법 §60②, 시행령 §49①).');
      }
    } else if (market.relatedParty === true) {
      notes.push('특수관계자 간 거래만 있는 경우 시가로 보기 어려워 보충적 평가방법을 적용했습니다.');
    }

    var typeCode, typeLabel, typeReason;
    if (under3) {
      typeCode = 'under3'; typeLabel = '사업개시 후 3년 미만 — 순자산가치 단독';
      typeReason = '사업개시 후 3년 미만 법인은 가중평균하지 않고 순자산가치로 평가합니다(시행령 §54④2호).';
    } else if (band) {
      typeCode = band; typeLabel = BAND[band].label;
      typeReason = '부동산등 비율 ' + ratio.toFixed(1) + '% → ' + BAND[band].label + ' 기준을 적용합니다.';
    } else {
      typeCode = null; typeLabel = '판정 불가';
      typeReason = '부동산등 가액과 자산총계가 있어야 평가유형을 정할 수 있습니다.';
    }

    /* 보충적 평가액 */
    var weighted = null, floorAmt = null, supplementary = null, floorApplied = false;
    if (nav !== null) {
      if (under3) {
        supplementary = nav;
      } else if (niv !== null && band) {
        var B = BAND[band];
        weighted = (niv * B.wNI + nav * B.wNA) / (B.wNI + B.wNA);
        floorAmt = nav * B.floorRate;
        supplementary = Math.max(weighted, floorAmt);
        floorApplied = floorAmt > weighted;
      }
    }
    if (priceSource !== 'market') {
      price = supplementary === null ? null : floor0(supplementary);
      basis = under3
        ? '순자산가치 단독 (시행령 §54④2호)'
        : (band ? BAND[band].formula : '');
    }

    if (priceSource !== 'market' && price === null) {
      if (missing.length === 0) {
        if (niv === null) missing.push({ key: 'netIncomes', label: '최근 3개년 당기순이익(3개년 모두)' });
        if (!band) missing.push({ key: 'realEstate', label: '부동산등 비율 판정값' });
      }
    }

    var companyValue = (price !== null && shares) ? price * shares : null;
    var repPct = num(f.repOwnPct);
    var ownerValue = (companyValue !== null && repPct !== null) ? Math.floor(companyValue * repPct / 100) : null;

    if (reValue === null && reBook !== null && reBook > 0) {
      notes.push('부동산을 장부가로 반영했습니다. 감정가·기준시가가 확인되면 순자산가치와 부동산등 비율이 달라질 수 있습니다(시행령 §55①).');
    }
    if (reValue !== null && reBook !== null && reValue !== reBook) {
      notes.push('부동산 평가액과 장부가의 차액(' + (reAdjust).toLocaleString('ko-KR') + '원)을 순자산가액에 반영했습니다(장부가 기준 잠정).');
    }
    if (wni.ok && wni.clamped) {
      notes.push('최근 3년 가중평균 순손익액이 음수여서 0으로 보았습니다(시행령 §56① 후단). 순자산가치 하한이 적용됩니다.');
    }
    if (floorApplied) {
      notes.push('가중평균액이 순자산가치의 ' + (BAND[typeCode] ? BAND[typeCode].floorRate * 100 : 80) + '% 보다 낮아 하한을 적용했습니다.');
    }
    notes.push('순손익액은 재무제표상 당기순이익으로 계산한 잠정값입니다. 실제 평가에서는 세무조정 후 순손익액(시행령 §56④)을 써야 하므로 세무대리인 검산이 필요합니다.');

    return {
      ok: missing.length === 0 && price !== null,
      missing: missing,
      notes: notes,
      warnings: warnings,
      input: {
        shares: shares, equity: equity, assets: assets, realEstateBook: reBook,
        realEstateValue: reValue, indirectRealEstate: indirect, capRate: capRate,
        evalDate: f.evalDate || null, openDate: f.openDate || null, repOwnPct: repPct
      },
      type: {
        code: typeCode, label: typeLabel, reason: typeReason, band: band ? BAND[band] : null,
        under3: under3, ageYears: years
      },
      realEstate: {
        book: reBook, value: reValue, used: reUsed, indirect: indirect, total: reTotal,
        ratio: ratio, band: band
      },
      netIncome: {
        amounts: netIncomes.slice(0, 3).map(num),
        perShare: perShare,
        weightedPerShare: wni.ok ? wni.value : null,
        rawWeightedPerShare: wni.ok ? wni.raw : null,
        clamped: !!(wni.ok && wni.clamped),
        formula: wni.ok ? wni.formula : null,
        capRate: capRate,
        value: niv
      },
      netAsset: {
        equity: equity, adjustment: reAdjust, value: netAssetValue,
        perShare: nav,
        formula: netAssetValue !== null && shares ? netAssetValue.toLocaleString('ko-KR') + '원 ÷ ' + shares.toLocaleString('ko-KR') + '주' : null
      },
      weighted: weighted === null ? null : {
        value: weighted,
        formula: niv !== null && band ? '(' + Math.round(niv).toLocaleString('ko-KR') + '×' + BAND[band].wNI + ' + ' +
          Math.round(nav).toLocaleString('ko-KR') + '×' + BAND[band].wNA + ') ÷ ' + (BAND[band].wNI + BAND[band].wNA) : null
      },
      floor: floorAmt === null ? null : { rate: BAND[typeCode] ? BAND[typeCode].floorRate : FLOOR_RATE, value: floorAmt, applied: floorApplied },
      price: {
        perShare: price,
        source: priceSource,
        basis: basis,
        note: priceSource === 'market' ? '시가를 적용했습니다. 보충적 평가액은 참고값으로 함께 표시합니다.' : basis,
        supplementary: supplementary === null ? null : floor0(supplementary)
      },
      companyValue: companyValue,
      ownerValue: ownerValue,
      law: '상속세 및 증여세법 §60·§63, 시행령 §54·§55·§56'
    };
  }

  root.KB_VALUATION = {
    evaluate: evaluate,
    weightedNetIncome: weightedNetIncome,
    bandOf: bandOf,
    BAND: BAND,
    CAP_RATE_DEFAULT: CAP_RATE_DEFAULT,
    FLOOR_RATE: FLOOR_RATE
  };
})(typeof window !== 'undefined' ? window : globalThis);
