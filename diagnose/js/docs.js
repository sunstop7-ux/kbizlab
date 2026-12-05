/* ============================================================================
 * KbizLab 기업 통합진단 · 초안 문서 생성 (docs.js)
 *  - 6개 GPT의 핵심 기능(연구개발개요서 · 벤처/이노비즈/메인비즈 사업계획서)을 흡수한다.
 *  - 원칙: 입력값만 쓴다. 모르는 값은 [확인 필요]로 남긴다. 수치를 창작하지 않는다.
 * ========================================================================== */
(function (root) {
  'use strict';

  var NEED = '[확인 필요]';

  /* 전용 연구공간 형태 — 폼(<select name="labSpaceMode">)의 값과 1:1 */
  var LAB_SPACE = {
    ceiling: '고정 벽체(바닥~천장)와 별도 출입문을 갖춘 독립 공간',
    '2m': '바닥 2m 이상 벽체(고정·이동)와 별도 출입문으로 구분된 독립 공간',
    partition50: '칸막이로 구분된 공간(50㎡ 이하 중소기업·벤처에 한해 인정)',
    none: '독립 공간을 갖추지 못한 상태',
    door: '고정 벽체와 별도 출입문을 갖춘 독립 공간',
    partition: '칸막이로 구분된 공간(50㎡ 이하 중소기업·벤처에 한해 인정)'
  };

  function won(v) {
    if (v === null || v === undefined || v === '' || isNaN(Number(v))) return NEED;
    var n = Number(v);
    if (Math.abs(n) >= 1e8) {
      var e = n / 1e8;
      return (Math.abs(e) >= 100 ? Math.round(e) : Math.round(e * 10) / 10).toLocaleString('ko-KR') + '억원';
    }
    if (Math.abs(n) >= 1e4) return Math.round(n / 1e4).toLocaleString('ko-KR') + '만원';
    return n.toLocaleString('ko-KR') + '원';
  }
  function txt(v, suffix) {
    if (v === null || v === undefined || v === '') return NEED;
    return String(v) + (suffix || '');
  }
  function pct(a, b) {
    if (!a || !b) return NEED;
    return (a / b * 100).toFixed(1) + '%';
  }
  function years(openDate, now) {
    if (!openDate) return null;
    var d = new Date(openDate), n = now ? new Date(now) : new Date();
    if (isNaN(d.getTime())) return null;
    return Math.floor((n - d) / (365.2425 * 86400000));
  }
  function industryName(f) {
    var map = {
      manufacturing: '제조업(기타)', sw: '소프트웨어·정보서비스', machinery: '기계·장비 제조·통신',
      electric: '전기·전자·반도체 부품', computer: '컴퓨터·주변장치·사무기기', medical: '의료·정밀·광학기기',
      pharma: '의약품·바이오', other: '도소매·건설·기타 서비스'
    };
    return f.industryText || map[f.industry] || NEED;
  }
  function companyLine(f) {
    return '회사명 ' + txt(f.companyName) + ', 사업자등록번호 ' + txt(f.bizNo) + ', 개업일 ' + txt(f.openDate) +
      ', 대표자 ' + txt(f.repName) + '.';
  }

  /* ── 1. 연구개발개요서 ─────────────────────────────────────── */
  function rdPlan(f, ctx) {
    var age = years(f.openDate, ctx.now);
    var rndRatio = pct(Number(f.rndCost), Number(f.revenue));
    return {
      id: 'rd',
      title: '연구개발개요서 (초안)',
      subtitle: '기업부설연구소·연구개발전담부서 인정 신청용',
      law: '기업부설연구소등의 연구개발 지원에 관한 법률 시행규칙 별지 서식',
      sections: [
        { h: '1. 기업 현황', ps: [
          companyLine(f),
          '당사는 ' + industryName(f) + ' 분야에서 ' + (age === null ? NEED : age + '년') + '간 사업을 운영하고 있으며, 상시근로자는 ' +
          txt(f.employees, '명') + ', 직전 사업연도 매출액은 ' + won(f.revenue) + '입니다.',
          '중소기업 해당 여부: ' + (f.smeOk === true ? '중소기업' : f.smeOk === false ? '중소기업 아님' : NEED) +
          ' / 기업 규모: ' + txt(f.sizeClass) + '.'
        ] },
        { h: '2. 연구개발 조직', ps: [
          '연구개발 조직 형태는 ' + (f.labKind === 'dept' ? '연구개발전담부서' : f.labKind === 'none' ? '연구 조직 없음(설립 예정)' : '기업부설연구소') + '이며, 명칭은 ' + NEED + '입니다.',
          '연구전담요원은 ' + txt(f.staffCount, '명') + '(자격 충족 ' + txt(f.staffQualified, '명') + ')으로, 연구 외 업무를 겸하지 않는 전담 인력입니다.',
          '주요 연구인력의 학력·전공·담당업무는 아래 표에 정리합니다.'
        ],
          table: {
            head: ['성명', '학력·전공', '담당업무', '연구경력'],
            rows: [[NEED, NEED, NEED, NEED], [NEED, NEED, NEED, NEED]]
          } },
        { h: '3. 연구 시설·장비', ps: [
          '연구 전용 공간은 ' + txt(f.labSpaceArea, '㎡') + ' 규모로, ' +
          (LAB_SPACE[f.labSpaceMode] || '독립 공간을 갖추지 못한 상태') + '입니다.',
          '연구 전용 기자재·부대시설: ' + (f.labEquip ? '구비' : NEED) + '. 건축물 적법 여부: ' +
          (f.labLegalBuilding ? '주거용·가건물 아님' : NEED) + '.'
        ],
          table: { head: ['기자재명', '수량', '용도', '비고'], rows: [[NEED, NEED, NEED, NEED]] } },
        { h: '4. 연구개발 실적', ps: [
          '보유 지식재산권은 ' + txt(f.patents, '건') + '입니다. 정부 R&D 수행 이력: ' + NEED + '. 외부 투자 유치: ' + won(f.investedAmount) + '.',
          '직전 사업연도 연구개발비는 ' + won(f.rndCost) + '으로 매출액 대비 ' + rndRatio + '입니다.' +
          (f.rndCost ? '' : ' (연구개발비는 확인 후 기재합니다.)')
        ] },
        { h: '5. 향후 연구개발 계획', ps: [
          '과제명: ' + NEED + ' / 연구기간: ' + NEED + ' / 연구목표: ' + NEED,
          '핵심 연구내용과 기대효과는 확정 후 기재합니다. (근거 없는 성과 수치는 기재하지 않습니다.)'
        ] },
        { h: '6. 첨부 서류', ps: [
          '연구개발활동 개요서, 연구 기자재 현황, 연구개발인력 현황, 조직도, 연구소 도면(현판·내부 사진 포함), 중소기업 기준검토표 등.'
        ] }
      ]
    };
  }

  /* ── 2. 벤처기업확인 사업계획서 ─────────────────────────────── */
  function venturePlan(f, ctx) {
    var v = (ctx.ventureVariant || 'rnd');
    var variantName = v === 'invest' ? '벤처투자유형' : v === 'growth' ? '혁신성장유형' : '연구개발유형';
    var age = years(f.openDate, ctx.now);
    return {
      id: 'venture',
      title: '벤처기업확인 사업계획서 (목차·초안)',
      subtitle: variantName + ' 기준',
      law: '벤처기업육성에 관한 특별법 §2의2, 벤처기업확인요령(고시 제2026-68호)',
      sections: [
        { h: '1. 기업 개요', ps: [
          companyLine(f),
          '업력 ' + (age === null ? NEED : age + '년') + ', 상시근로자 ' + txt(f.employees, '명') + ', 직전 사업연도 매출 ' + won(f.revenue) + '.',
          '주요 제품·서비스: ' + NEED + ' (핵심 기술과 고객을 한 문장으로 정리합니다.)'
        ] },
        { h: '2. 기술 개발 현황', ps: [
          '연구개발 조직: ' + (f.researchOrg ? '보유(연구소·전담부서)' : '미보유') + ', 연구전담요원 ' + txt(f.staffCount, '명') + '.',
          '직전 4분기 연구개발비: ' + won(f.rndCost) + ' (매출 대비 ' + pct(Number(f.rndCost), Number(f.revenue)) + ').',
          '지식재산권 ' + txt(f.patents, '건') + '. 기술개발 이력과 핵심 기술의 차별성은 ' + NEED + '.'
        ] },
        { h: '3. 시장 분석', ps: [
          '목표시장 규모: ' + NEED + ' / 성장률: ' + NEED + ' / 주요 경쟁사: ' + NEED + '.',
          '고객 확보 현황과 주요 거래처는 ' + NEED + ' (매출원장·거래처 계약으로 증빙합니다).'
        ] },
        { h: '4. 사업화 계획', ps: [
          '제품화·양산 일정: ' + NEED + ' / 필요 자금: ' + NEED + ' / 자금 사용 계획: ' + NEED + '.',
          '향후 3년 매출 목표는 ' + NEED + ' (근거 없는 목표 수치는 기재하지 않습니다).'
        ] },
        { h: '5. 성장성', ps: [
          '성장 증빙: 매출 추이 ' + won(f.revenue) + ', 고용 ' + txt(f.employees, '명') + '.',
          '정부 R&D·투자 유치 실적: ' + won(f.investedAmount) + '. 추가 성장 근거는 ' + NEED + '.'
        ] },
        { h: '6. 제출 서류', ps: [
          '사업계획서, 중소기업확인서, 사업자등록증, 법인등기부등본, 부가가치세과세표준확인원(직전 4분기), 재무제표, 매출원장, 4대보험가입자명부, 연구개발조직 인정서 등.'
        ] }
      ]
    };
  }

  /* ── 3. 이노비즈 기술사업계획서 ─────────────────────────────── */
  function innobizPlan(f, ctx) {
    var age = years(f.openDate, ctx.now);
    return {
      id: 'innobiz',
      title: '기술사업계획서 (목차·초안)',
      subtitle: '이노비즈(기술혁신형 중소기업) 신청용',
      law: '중소기업 기술혁신 촉진법 §15, Inno-Biz 운영규정(고시 제2026-44호)',
      sections: [
        { h: '1. 기업 일반현황', ps: [
          companyLine(f),
          '업력 ' + (age === null ? NEED : age + '년') + ' · 상시근로자 ' + txt(f.employees, '명') + ' · 매출 ' + won(f.revenue) + '.',
          '주력 제품: ' + NEED + ' / 사업장: ' + NEED + '.'
        ] },
        { h: '2. 기술혁신 역량', ps: [
          '연구개발비 ' + won(f.rndCost) + '(매출 대비 ' + pct(Number(f.rndCost), Number(f.revenue)) + '), 연구전담요원 ' + txt(f.staffCount, '명') + '.',
          '연구소·전담부서: ' + (f.researchOrg ? '보유' : '미보유 — 인정 신청을 먼저 검토합니다.') + '.',
          '보유 기술과 지식재산권 ' + txt(f.patents, '건') + '. 핵심 기술의 차별성: ' + NEED + '.'
        ] },
        { h: '3. 기술사업화 역량', ps: [
          '제품화 단계: ' + NEED + ' / 생산·품질 체계: ' + NEED + ' / 주요 고객: ' + NEED + '.',
          '매출 실적 ' + won(f.revenue) + ', 영업이익 ' + won(f.opIncome) + '.'
        ] },
        { h: '4. 기술혁신 경영', ps: [
          '경영자의 기술 경험: ' + NEED + ' / 조직·인사 제도: ' + (f.innovDocs ? '문서화되어 있음' : '문서화 보완 필요') + '.',
          '중장기 기술개발 계획: ' + NEED + '.'
        ] },
        { h: '5. 기술혁신 성과', ps: [
          '지식재산권 ' + txt(f.patents, '건') + ', 인증·수상: ' + (f.awards ? '보유' : NEED) + '.',
          '매출·고용 성과와 향후 계획: ' + NEED + '. (평가지표 1,000점 기준 — 부문별 배점표는 툴의 「공식 배점표」에서 확인)'
        ] },
        { h: '6. 제출 서류', ps: [
          '사업자등록증, 법인등기부등본, 주주명부·조직도, 표준재무제표증명원(최근 3개년), 부가가치세 과세표준증명원, 국세·지방세 납세증명서, 4대보험 완납증명서, 4대보험 가입자명부, 지식재산권 등록원부, 연구소·전담부서 인정서.'
        ] }
      ]
    };
  }

  /* ── 4. 메인비즈 경영혁신 사업계획서 ────────────────────────── */
  function mainbizPlan(f, ctx) {
    return {
      id: 'mainbiz',
      title: '경영혁신 사업계획서 (목차·초안)',
      subtitle: '메인비즈(경영혁신형 중소기업) 신청용',
      law: '중소기업 기술혁신 촉진법 §15, Main-Biz 운영규정(고시 제2026-45호)',
      sections: [
        { h: '1. 기업 개요', ps: [
          companyLine(f),
          '상시근로자 ' + txt(f.employees, '명') + ' · 매출 ' + won(f.revenue) + ' · 부채비율 ' +
          (f.equity > 0 && f.liabilities != null ? Math.round(f.liabilities / f.equity * 100) + '%' : NEED) + '.',
          '주요 사업: ' + NEED + '.'
        ] },
        { h: '2. 경영혁신 인프라 (350점)', ps: [
          '리더십 — 경영 비전과 중장기 목표: ' + NEED + ' / 경영자의 전문기술 경력: ' + NEED + '.',
          '혁신 전략 — 혁신목표 설정과 이행 관리: ' + NEED + '.',
          '경영 자원 — 전문인력 ' + txt(f.employees, '명') + ', 특허·상표 ' + txt(f.patents, '건') + '.',
          '성과 관리 — 성과지표 측정·분석 체계: ' + (f.innovDocs ? '문서화 진행' : NEED) + '.'
        ] },
        { h: '3. 경영혁신 활동 (400점)', ps: [
          '조직 혁신 — 조직·인력관리, 교육훈련, 복리후생: ' + NEED + '.',
          '제품 혁신 — 제품 포트폴리오와 개발 프로세스: ' + NEED + '.',
          '공정 혁신 — 생산·품질·구매 관리: ' + NEED + '.',
          '마케팅 혁신 — 목표시장·고객관계 관리: ' + NEED + '.'
        ] },
        { h: '4. 경영혁신 성과 (250점)', ps: [
          '비재무 성과 — 이직률, 고객만족도: ' + NEED + '.',
          '재무 성과 — 매출액 ' + won(f.revenue) + ', 영업이익 ' + won(f.opIncome) + ', 자산 ' + won(f.assets) + '.',
          '성장률·수익성 지표는 재무제표 확정 후 기재합니다.'
        ] },
        { h: '5. 제출 서류', ps: [
          '사업자등록증, 재무제표(최근 3개년), 부가세증명원, 4대보험가입자명부, 국세·지방세 완납증명서, 조직도, 기술사업계획서, 각종 인증·수상 자료 등.'
        ] }
      ]
    };
  }

  var BUILDERS = { rd: rdPlan, venture: venturePlan, innobiz: innobizPlan, mainbiz: mainbizPlan };

  function build(type, form, ctx) {
    var b = BUILDERS[type];
    if (!b) throw new Error('알 수 없는 문서 유형: ' + type);
    return b(form || {}, ctx || { now: new Date().toISOString().slice(0, 10) });
  }

  /* 인쇄·복사용 텍스트 */
  function toText(doc, form) {
    var L = [];
    L.push('[KbizLab] ' + doc.title);
    L.push(doc.subtitle + ' · ' + (form && form.companyName ? form.companyName : '(회사명 미입력)'));
    L.push('');
    doc.sections.forEach(function (s) {
      L.push('■ ' + s.h);
      (s.ps || []).forEach(function (p) { L.push(p); });
      if (s.table) {
        L.push('  | ' + s.table.head.join(' | ') + ' |');
        s.table.rows.forEach(function (r) { L.push('  | ' + r.join(' | ') + ' |'); });
      }
      L.push('');
    });
    L.push('※ [확인 필요] 항목은 대표님이 확인해 채워 주세요. 근거 없는 수치는 넣지 않았습니다.');
    L.push('근거: ' + doc.law);
    return L.join('\n');
  }

  root.KB_DOCS = { build: build, toText: toText, NEED: NEED, won: won };
})(typeof window !== 'undefined' ? window : globalThis);
