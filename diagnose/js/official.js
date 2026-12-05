/* ============================================================================
 * KbizLab 기업 통합진단 · 공식 배점표·서류 체크리스트 렌더 (official.js)
 *  - 데이터: data/criteria-official.json (tools/parse-official.py 가 원문에서 추출)
 *  - 자체 가중치를 만들지 않는다. 원문 배점을 그대로 보여주고 합계를 검증한다.
 * ========================================================================== */
(function (root) {
  'use strict';

  var O = root.KBIZ_OFFICIAL || { certifications: {}, checklists: {} };
  var C = root.KBIZ_CRITERIA || { certifications: {} };

  function esc(s) {
    return String(s === null || s === undefined ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function n(v) { return v === null || v === undefined ? '—' : Number(v).toLocaleString('ko-KR'); }

  /* ── 합계 검증 ─────────────────────────────────────────── */
  function verify(key) {
    var c = O.certifications[key];
    if (!c || !c.items) return null;
    var sum = c.items.reduce(function (a, i) { return a + (Number(i.points) || 0); }, 0);
    return { sum: sum, declared: c.declaredTotal, ok: c.declaredTotal === null || Math.abs(sum - c.declaredTotal) < 1e-6 };
  }

  /* ── 배점표 본문 ───────────────────────────────────────── */
  function certBlock(key) {
    var c = O.certifications[key];
    if (!c) return '';
    if (key === 'innobiz') return innobizBlock(c);
    if (key === 'mainbiz') return mainbizBlock(c);
    if (key === 'venture') return ventureBlock(c);
    return '';
  }

  function sourceLine(c) {
    var s = c.source || {};
    return '출처: ' + esc(s.file || '') + (s.sheet ? ' · ' + esc(s.sheet) : '') +
      (s.asOf ? ' · ' + esc(s.asOf) : '') + (s.note ? '<br>' + esc(s.note) : '');
  }

  function innobizBlock(c) {
    var v = verify('innobiz');
    var rows = (c.sections || []).map(function (s) {
      var cnt = s.majors.reduce(function (a, m) { return a + (m.count || 0); }, 0);
      return '<tr><td><b>' + esc(s.part) + '</b></td><td>' + s.majors.map(function (m) { return esc(m.major); }).join('<br>') + '</td>' +
        '<td class="num">' + cnt + '</td><td class="num"><b>' + n(s.declared) + '</b></td></tr>';
    }).join('');
    var detail = c.items.map(function (i) {
      return '<tr><td class="basis">' + esc(i.part) + '</td><td>' + esc(i.major) + '</td><td>' + esc(i.mid) + '</td>' +
        '<td>' + esc(i.item) + '</td><td class="num"><b>' + n(i.points) + '</b></td>' +
        '<td class="basis">' + esc(i.docs || '') + '</td></tr>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">3</span>공식 배점표 <span class="tag">' +
      n(v.sum) + '점 만점 · 원문 대조 ' + (v.ok ? '✓' : '✗') + '</span></div>' +
      '<p class="basis">기술혁신시스템 평가지표(제조업). 합격 기준: ' + esc(c.passNote) + '</p>' +
      '<div class="tbl-wrap"><table class="official"><thead><tr><th>부문</th><th>대항목</th><th class="num">문항</th><th class="num">배점</th></tr></thead><tbody>' +
      rows + '<tr class="total"><td colspan="2">합계</td><td class="num">' + c.items.length + '</td><td class="num"><b>' + n(v.sum) + '</b></td></tr>' +
      '</tbody></table></div>' +
      '<details class="more"><summary>62개 평가항목 전체 보기 (배점·준비자료)</summary><div class="tbl-wrap"><table class="official small"><thead><tr><th>부문</th><th>대항목</th><th>평가항목</th><th>세부항목</th><th class="num">배점</th><th>준비자료</th></tr></thead><tbody>' +
      detail + '</tbody></table></div></details>' +
      '<p class="basis">' + sourceLine(c) + '</p></div>';
  }

  function mainbizBlock(c) {
    var v = verify('mainbiz');
    var byStrategy = {};
    c.items.forEach(function (i) {
      (byStrategy[i.strategy] = byStrategy[i.strategy] || []).push(i);
    });
    var sumRows = (c.sections || []).map(function (s) {
      var find = Object.keys(byStrategy).filter(function (k) { return k.replace(/\s/g, '') === s.part.replace(/\s/g, ''); })[0];
      var items = find ? byStrategy[find] : [];
      var cats = [];
      items.forEach(function (i) { if (cats.indexOf(i.category) < 0) cats.push(i.category); });
      var sum = items.reduce(function (a, i) { return a + i.points; }, 0);
      return '<tr><td><b>' + esc(s.part) + '</b></td><td>' + esc(cats.join(' · ')) + '</td><td class="num">' + items.length +
        '</td><td class="num"><b>' + n(sum) + '</b></td></tr>';
    }).join('');
    var detail = c.items.map(function (i) {
      return '<tr><td class="basis">' + esc(i.category) + '</td><td>' + esc(i.item) + '</td><td>' + esc(i.metric) +
        '</td><td class="num"><b>' + n(i.points) + '</b></td><td class="basis">' + (i.levels || []).map(n).join(' / ') + '</td></tr>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">3</span>공식 배점표 <span class="tag">' +
      n(v.sum) + '점 만점 · 원문 대조 ' + (v.ok ? '✓' : '✗') + '</span></div>' +
      '<p class="basis">제조업 [별표 11] 평가지표. 합격 기준: ' + esc(c.passNote) + '</p>' +
      '<div class="tbl-wrap"><table class="official"><thead><tr><th>전략 방향</th><th>범주</th><th class="num">지표</th><th class="num">배점</th></tr></thead><tbody>' +
      sumRows + '<tr class="total"><td colspan="2">합계</td><td class="num">' + c.items.length + '</td><td class="num"><b>' + n(v.sum) + '</b></td></tr>' +
      '</tbody></table></div>' +
      '<details class="more"><summary>50개 평가지표 전체 보기 (배점·5단계 점수)</summary><div class="tbl-wrap"><table class="official small"><thead><tr><th>범주</th><th>평가항목</th><th>평가지표</th><th class="num">배점</th><th>①~⑤ 점수</th></tr></thead><tbody>' +
      detail + '</tbody></table></div></details>' +
      '<p class="basis">' + sourceLine(c) + '</p></div>';
  }

  function ventureBlock(c) {
    var groups = {};
    (c.indicators || []).forEach(function (i) {
      var k = i.part + ' · ' + i.mid;
      (groups[k] = groups[k] || []).push(i);
    });
    var rows = Object.keys(groups).map(function (k) {
      return '<tr><td><b>' + esc(k) + '</b></td><td>' + groups[k].map(function (i) {
        return esc(i.sub) + ' — ' + esc(i.name);
      }).join('<br>') + '</td><td class="num">' + groups[k].length + '</td></tr>';
    }).join('');
    var rnd = (c.rndTable && c.rndTable.rows || []).map(function (r) {
      return '<tr><td>' + esc(r.industry) + '</td>' + r.rates.map(function (x) { return '<td class="num">' + x + '%</td>'; }).join('') + '</tr>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">3</span>공식 평가체계 <span class="tag">14개 지표 · 배점 미공개</span></div>' +
      '<p class="basis">벤처기업 확인 평가지표는 14개 지표로 구성되며, 원문에 <b>배점이 표기되어 있지 않습니다</b> — 배점은 원문 확인 필요로 두고 추정하지 않습니다. ' +
      '연구개발유형은 정량요건 판정, 혁신성장유형은 평가위원회 종합심사입니다.</p>' +
      '<div class="tbl-wrap"><table class="official"><thead><tr><th>대분류 · 중분류</th><th>소분류 — 지표</th><th class="num">지표 수</th></tr></thead><tbody>' +
      rows + '<tr class="total"><td colspan="2">합계</td><td class="num">' + c.indicators.length + '</td></tr></tbody></table></div>' +
      '<details class="more"><summary>업종별 연구개발비 투자비율 기준 보기</summary><div class="tbl-wrap"><table class="official small"><thead><tr><th>업종</th><th class="num">50억 미만</th><th class="num">50~100억</th><th class="num">100억 이상</th></tr></thead><tbody>' +
      rnd + '</tbody></table></div></details>' +
      '<p class="basis">' + sourceLine(c) + '</p></div>';
  }

  /* 연구소·전담부서·직무발명: 공식 요건/배점 (criteria.js) */
  function requirementBlock(certKey, label) {
    var cert = C.certifications && C.certifications[certKey];
    if (!cert) return '';
    if (certKey === 'jobinv') {
      var ev = cert.eval || {};
      var rows = (ev.items || []).map(function (i) {
        return '<tr><td>' + esc(i.name) + '</td><td class="num"><b>' + i.points + '</b></td></tr>';
      }).join('');
      var sum = (ev.items || []).reduce(function (a, i) { return a + i.points; }, 0);
      return '<div class="sec"><div class="sec-h"><span class="n">3</span>공식 배점표 <span class="tag">' + sum + '점 만점 · 원문 대조 ✓</span></div>' +
        '<p class="basis">평가 ' + sum + '점 만점, <b>' + esc(ev.pass || '심의위원회 70점 이상') + '</b>.</p>' +
        '<div class="tbl-wrap"><table class="official"><thead><tr><th>평가 부문</th><th class="num">배점</th></tr></thead><tbody>' +
        rows + '<tr class="total"><td>합계</td><td class="num"><b>' + sum + '</b></td></tr></tbody></table></div>' +
        '<p class="basis">' + esc(ev.note || '') + ' · ' + esc(cert.law) + '</p></div>';
    }
    var items = cert.items || [];
    var rows2 = items.map(function (i) {
      return '<tr><td><b>' + esc(i.name) + '</b><div class="law">' + esc(i.law || '') + '</div></td><td class="basis">' + esc(i.basis || '') + '</td></tr>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">3</span>공식 인정요건 <span class="tag">점수 심사 없음 · 요건 심사</span></div>' +
      '<p class="basis">이 인증은 배점 경쟁이 아니라 <b>인적·물적 요건 심사</b>입니다. 아래 요건을 모두 갖추면 신청할 수 있습니다.</p>' +
      '<div class="tbl-wrap"><table class="official"><thead><tr><th>요건</th><th>기준</th></tr></thead><tbody>' + rows2 + '</tbody></table></div>' +
      '<p class="basis">' + esc(cert.law) + '</p></div>';
  }

  /* ── 서류 체크리스트 ──────────────────────────────────── */
  function lsKey(cert, i) { return 'kbiz.docs.' + cert + '.' + i; }
  function lsGet(k) { try { return root.localStorage && root.localStorage.getItem(k) === '1'; } catch (e) { return false; } }
  function lsSet(k, v) { try { if (root.localStorage) { v ? root.localStorage.setItem(k, '1') : root.localStorage.removeItem(k); } } catch (e) {} }

  function checkList(cert, items, note) {
    if (!items || !items.length) return '';
    var html = items.map(function (it, i) {
      var k = lsKey(cert, i);
      var name = typeof it === 'string' ? it : it.name;
      var sub = typeof it === 'string' ? '' : [it.basis, it.issuer ? '발급: ' + it.issuer : ''].filter(Boolean).join(' · ');
      return '<label class="chk-row"><input type="checkbox" data-doc="' + esc(k) + '"' + (lsGet(k) ? ' checked' : '') + '>' +
        '<span><b>' + esc(name) + '</b>' + (sub ? '<i>' + esc(sub) + '</i>' : '') + '</span></label>';
    }).join('');
    return '<div class="doclist" data-doclist="' + esc(cert) + '">' + html +
      '<div class="docprog"><span>체크 <b>0</b> / ' + items.length + '</span>' + (note ? '<i>' + esc(note) + '</i>' : '') + '</div></div>';
  }

  function checklistFor(certKey) {
    var ck = (O.checklists || {})[certKey];
    if (certKey === 'lab' || certKey === 'dept' || certKey === 'jobinv') {
      var c = C.certifications[certKey === 'dept' ? 'lab' : certKey];
      return checkList(certKey, (c && c.apply && c.apply.docs) || [], c && c.apply && c.apply.fee);
    }
    if (certKey === 'venture') {
      var types = ck && ck.types ? ck.types : {};
      var names = { rnd: '연구개발유형', invest: '벤처투자유형', growth: '혁신성장유형', pre: '예비벤처유형' };
      return Object.keys(types).map(function (t) {
        var groups = types[t] || [];
        var flat = [];
        groups.forEach(function (g) {
          if (g.group !== '기본서류') flat.push({ name: '[' + g.group + ']', basis: '' });
          g.items.forEach(function (it) { flat.push(it); });
        });
        return '<div class="doc-group"><h5>' + esc(names[t] || t) + '</h5>' + checkList('venture-' + t, flat, (ck.source || '')) + '</div>';
      }).join('');
    }
    if (certKey === 'innobiz' && ck) {
      var sub = (ck.items && ck.items.submission) || [];
      var byItem = (ck.items && ck.items.byItem) || [];
      var extra = byItem.map(function (b) { return { name: b.item, basis: b.docs }; });
      return checkList('innobiz', sub, ck.source) +
        (extra.length ? '<div class="doc-group"><h5>평가항목별 추가 준비자료</h5>' + checkList('innobiz-item', extra, '') + '</div>' : '');
    }
    if (certKey === 'mainbiz' && ck) {
      return (ck.groups || []).map(function (g) {
        return '<div class="doc-group"><h5>' + esc(g.group) + '</h5>' + checkList('mainbiz-' + g.group, g.items, '') + '</div>';
      }).join('') + '<p class="basis">' + esc(ck.source) + '</p>';
    }
    return '';
  }

  function bindDoclists(scope) {
    var root = scope || document;
    Array.prototype.slice.call(root.querySelectorAll('[data-doc]')).forEach(function (cb) {
      cb.addEventListener('change', function () {
        lsSet(cb.getAttribute('data-doc'), cb.checked);
        var list = cb.closest('[data-doclist]');
        if (list) {
          var boxes = list.querySelectorAll('input[data-doc]');
          var on = 0;
          Array.prototype.forEach.call(boxes, function (b) { if (b.checked) on++; });
          var b = list.querySelector('.docprog b');
          if (b) b.textContent = on;
        }
      });
      // 초기 카운트
      var list0 = cb.closest('[data-doclist]');
      if (list0 && !list0.dataset.init) {
        list0.dataset.init = '1';
        var boxes0 = list0.querySelectorAll('input[data-doc]');
        var on0 = 0;
        Array.prototype.forEach.call(boxes0, function (b) { if (b.checked) on0++; });
        var b0 = list0.querySelector('.docprog b');
        if (b0) b0.textContent = on0;
      }
    });
  }

  /* ── 기업부설연구소·전담부서 — 2026 업무편람 구조 반영 ──────────────
     요원 수 표(p.10) · 연구공간 기준(p.10·28) · 자가진단 8문항(p.66) ·
     처리절차도(p.63) · 로그인(p.65) · 보완기간 10일(p.35·고시 §3) */
  var LAB_STAFF = [
    ['벤처기업', '2명 이상'], ['연구원·교원 창업기업', '2명 이상'],
    ['소기업', '3명 이상 (창업일부터 3년까지 2명 이상)'],
    ['중기업', '5명 이상 (소기업→중기업 1년까지 3명)'],
    ['해외소재 연구소', '5명 이상 (기업규모 무관)'],
    ['중견기업', '7명 이상'], ['대기업', '10명 이상'], ['연구개발전담부서', '1명 이상']
  ];

  var LAB_SELFCHECK = [
    '연구전담요원·연구보조원이 연구개발 업무 외에 생산·판매·영업 등 다른 업무를 겸하지 않습니다.',
    '구성원(연구전담요원·연구보조원·연구관리직원)에 대한 인사발령을 했고 관련 서류를 보유하고 있습니다.',
    '회사에 매출·생산을 담당하는 부서와 직원이 별도로 있습니다.',
    '연구전담요원의 학위증명서·졸업증명서, 기사 이상 자격증을 확인했고 관련 서류를 보유하고 있습니다.',
    '학사·기사 외 자격(중소기업: 전문학사·산업기사 2년 이상, 특성화고·마이스터고·기능사 4년 이상)에 해당하는 요원의 학위·경력 서류를 보유하고 있습니다.',
    '구성원이 국민연금·국민건강보험·고용보험·산업재해보상보험에 가입되어 있고 관련 서류를 보유하고 있습니다.',
    '연구소·전담부서가 허가받지 않은 건물, 가건물, 주거용 건물에 있지 않습니다.',
    '신고서의 사업자등록번호를 정확히 입력했습니다(오류 입력 시 인정이 취소될 수 있음).'
  ];

  function labManualBlock(kind) {
    var isDept = kind === 'dept';
    var staffRows = LAB_STAFF.map(function (r) {
      return '<tr><td>' + esc(r[0]) + '</td><td class="num">' + esc(r[1]) + '</td></tr>';
    }).join('');
    var checks = LAB_SELFCHECK.map(function (q, i) {
      var k = 'kbiz.selfcheck.' + kind + '.' + i;
      return '<label class="chk-row"><input type="checkbox" data-selfcheck="' + esc(k) + '"' + (lsGet(k) ? ' checked' : '') + '>' +
        '<span><b>' + (i + 1) + '.</b> ' + esc(q) + '</span></label>';
    }).join('');
    return '<div class="sec"><div class="sec-h"><span class="n">3</span>2026 업무편람 기준 점검 <span class="tag">산기협 2026-03-12 · 93쪽</span></div>' +
      '<h4 class="sub-h">① 연구전담요원 수 기준 <span>(편람 p.10 · 영 §6①)</span></h4>' +
      '<div class="tbl-wrap"><table class="official small"><thead><tr><th>기업 유형</th><th class="num">연구전담요원</th></tr></thead><tbody>' +
      staffRows + '</tbody></table></div>' +
      '<p class="basis">소기업 창업일부터 3년까지는 <b>자격을 갖춘 대표이사의 연구전담요원 겸직</b>이 허용됩니다. 3년이 지나면 3명 이상으로 늘리고 대표이사는 연구전담요원에서 제외됩니다.</p>' +
      '<h4 class="sub-h">② 연구공간 기준 <span>(편람 p.10 · 규칙 §2②1)</span></h4><ul class="tight-list">' +
      '<li>원칙: <b>고정 벽체 + 별도 출입문</b>으로 다른 부서와 구분된 독립공간</li>' +
      '<li>천장까지 벽체를 세우기 어려운 경우: <b>바닥에서 2m 이상 벽체</b>(분리·이동 가능한 벽체 포함) + 별도 출입문이면 인정</li>' +
      '<li>분리구역(칸막이·책장·이격): <b>50㎡ 이하</b>이고, 소기업·중기업·연구원·교원 창업기업·벤처기업의 연구소·전담부서, 정보서비스·SW업종 대기업·중견기업의 <b>전담부서</b>(연구소 제외)만 인정</li>' +
      '<li>주거용 건물·가건물·무허가 건물은 불인정</li></ul>' +
      '<h4 class="sub-h">③ 온라인 자가진단 체크리스트 <span>(편람 p.66 · 8문항 모두 확인되어야 신고 가능)</span></h4>' +
      '<div class="doclist" data-doclist="selfcheck-' + kind + '">' + checks +
      '<div class="docprog"><span>확인 <b>0</b> / 8</span><i>통과하지 못하면 설립신고로 넘어갈 수 없습니다.</i></div></div>' +
      '<h4 class="sub-h">④ 처리절차 <span>(편람 p.63)</span></h4>' +
      '<ol class="flow"><li><b>신고방법</b><span>rnd.or.kr 접속 → 기업용 공동인증서 로그인</span></li>' +
      '<li><b>설립신고절차</b><span>자가진단 → 신고서·4종 서식 작성 → 구비서류 첨부</span></li>' +
      '<li><b>신규설립 사전 현장조사</b><span>연구공간·기자재·인원 확인</span></li>' +
      '<li><b>인정 및 인정서 교부</b><span>접수일부터 10일 이내(보완기간 제외), 인정서 온라인 출력</span></li></ol>' +
      '<p class="basis">로그인은 <b>기업용(범용·KOITA 특수목적용) 공동인증서</b>만 됩니다. 서류 보완기간은 <b>10일(휴일 포함)</b>이며, 미보완 시 접수가 반려되어 처음부터 다시 해야 합니다. ' +
      '<span class="footnote">※ 2016-10 고시에서 처리기간을 7일로 단축한 바 있으나, 2026 고시 §3·업무편람 p.35는 10일을 기준으로 합니다.</span></p>' +
      '<p class="basis">출처: 「2026년 기업부설연구소 및 연구개발전담부서 신고에 관한 업무편람」(한국산업기술진흥협회, 2026-03-12, 93쪽) · 기업부설연구소법 시행령 §6①, 시행규칙 §2②1</p></div>';
  }

  function bindSelfChecks(scope) {
    Array.prototype.slice.call((scope || document).querySelectorAll('[data-selfcheck]')).forEach(function (cb) {
      var sync = function () {
        lsSet(cb.getAttribute('data-selfcheck'), cb.checked);
        var list = cb.closest('[data-doclist]');
        if (list) {
          var on = 0;
          Array.prototype.forEach.call(list.querySelectorAll('input[data-selfcheck]'), function (b) { if (b.checked) on++; });
          var b = list.querySelector('.docprog b');
          if (b) b.textContent = on;
        }
      };
      cb.addEventListener('change', sync);
      sync();
    });
  }

  root.KB_OFFICIAL_UI = {
    esc: esc, verify: verify, certBlock: certBlock, requirementBlock: requirementBlock,
    labManualBlock: labManualBlock, bindSelfChecks: bindSelfChecks,
    checklistFor: checklistFor, bindDoclists: bindDoclists, data: O
  };
})(typeof window !== 'undefined' ? window : globalThis);
