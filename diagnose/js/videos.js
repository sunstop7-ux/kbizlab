/* ============================================================================
 * KbizLab 6대 인증 · 롱폼 영상 라이브러리 (videos.js)
 *  - 진단툴(diagnose/js/app.js)의 각 인증 카드와 전달용 시청 페이지(video.html)가
 *    같은 목록을 씁니다. 영상 파일은 diagnose/videos/ 에 함께 배포됩니다.
 *  - 카드 매핑: cardKey → 영상 id
 *      dept(1. 연구개발전담부서) → 02-rnd-dept
 *      lab (2. 기업부설연구소)   → 01-lab
 *      venture(3)               → 03-venture
 *      innobiz(4)               → 04-innobiz
 *      mainbiz(5)               → 05-mainbiz
 *      jobinv(6. 직무발명보상)   → 06-invention
 *  - 전달용 링크: https://kbizlab.co.kr/diagnose/video.html?id=<id>
 *    (비밀번호 게이트 없이 재생 · noindex)
 * ========================================================================== */
(function (w) {
  'use strict';

  var BASE = 'https://kbizlab.co.kr/diagnose/';

  var ITEMS = {
    '01-lab': {
      num: 1,
      id: '01-lab',
      cardKey: 'lab',
      name: '기업부설연구소',
      title: '기업부설연구소 설치 실습',
      sub: '실제 신청 절차 6단계 가이드 (2026)',
      file: 'videos/01-lab.mp4',
      poster: 'videos/posters/01-lab.png',
      captions: 'videos/captions/01-lab.vtt',
      desc: '수수료 0원, 접수일부터 10일. 산기협 공식 안내 영상 5편의 순서 그대로, 설립 요건부터 사후관리까지 여섯 단계로 따라갑니다.',
      summary: [
        '연구전담요원은 기업 규모에 따라 2~10명, 소기업은 3명(창업 3년까지 2명)입니다.',
        '독립된 연구공간과 전용 기자재가 핵심이고, 주거용 건물은 인정되지 않습니다.',
        '인정 후 세액공제·병역특례·지방세 감면까지 이어지는 흐름을 정리합니다.'
      ]
    },
    '02-rnd-dept': {
      num: 2,
      id: '02-rnd-dept',
      cardKey: 'dept',
      name: '연구개발전담부서',
      title: '연구개발전담부서 신고 실습',
      sub: '실제 신청 절차 6단계 가이드 (2026)',
      file: 'videos/02-rnd-dept.mp4',
      poster: 'videos/posters/02-rnd-dept.png',
      captions: 'videos/captions/02-rnd-dept.vtt',
      desc: '연구원이 1명뿐이어도 연구조직을 인정받는 방법이 있습니다. 같은 시스템, 같은 서류, 인적요건만 다른 전담부서 신고를 순서대로 정리했습니다.',
      summary: [
        '전담부서는 기업규모와 관계없이 연구전담요원 1명 이상이면 신청할 수 있습니다.',
        '독립된 연구공간(바닥 2m 이상 벽체 포함)과 연구전용 기자재가 필요합니다.',
        '연구 외 업무를 전담하는 상시 인력이 별도로 있어야 합니다.'
      ]
    },
    '03-venture': {
      num: 3,
      id: '03-venture',
      cardKey: 'venture',
      name: '벤처기업확인',
      title: '벤처기업확인 신청 실습',
      sub: '실제 신청 절차 실습 가이드 (2026)',
      file: 'videos/03-venture.mp4',
      poster: 'videos/posters/03-venture.png',
      captions: 'videos/captions/03-venture.vtt',
      desc: '유형 선택이 비용과 기간을 결정합니다. 벤처투자 17.5만원부터 혁신성장 45.5만원까지, 유형별 요건과 사업계획서 5개 항목을 실제 화면으로 따라갑니다.',
      summary: [
        '벤처투자·연구개발·혁신성장 유형의 판정 기준을 나란히 비교합니다.',
        '연구개발유형은 연구소 보유 + 직전 4분기 연구개발비(5천만원·업종별 비율)로 결정됩니다.',
        '확인서는 접수일부터 30일 이내, 유효기간은 3년입니다.'
      ]
    },
    '04-innobiz': {
      num: 4,
      id: '04-innobiz',
      cardKey: 'innobiz',
      name: '이노비즈',
      title: '이노비즈 인증 실습',
      sub: '실제 신청 절차 실습 가이드 (2026)',
      file: 'videos/04-innobiz.mp4',
      poster: 'videos/posters/04-innobiz.png',
      captions: 'videos/captions/04-innobiz.vtt',
      desc: '자가진단 650점은 티켓일 뿐, 최종은 현장평가 700점과 개별기술 B등급입니다. 제출 후 수정이 안 되는 배점 설계부터 13종 서류까지 정리했습니다.',
      summary: [
        '자가진단 650점 → 현장평가 700점 → 기술평가 B등급의 3단 관문을 설명합니다.',
        '기술혁신능력·사업화능력·경영능력·성과 4개 분야 배점 구조를 짚습니다.',
        '연구소·특허·연구개발비가 어느 항목 점수로 연결되는지 보여줍니다.'
      ]
    },
    '05-mainbiz': {
      num: 5,
      id: '05-mainbiz',
      cardKey: 'mainbiz',
      name: '메인비즈',
      title: '메인비즈 인증 실습',
      sub: '실제 신청 절차 실습 가이드 (2026)',
      file: 'videos/05-mainbiz.mp4',
      poster: 'videos/posters/05-mainbiz.png',
      captions: 'videos/captions/05-mainbiz.vtt',
      desc: '특허도 연구소도 없어도 됩니다. 경영혁신으로 인정받는 메인비즈의 제외사유 점검부터 현장평가 4대 질문 대응까지 실제 화면으로 설명합니다.',
      summary: [
        '이노비즈와 무엇이 다른지, 평가 3개 영역(인프라 350·활동 400·성과 250)을 설명합니다.',
        '자가진단 600점 → 현장평가 700점, 부채비율 1,000%·자본잠식 제외 기준을 정리합니다.',
        '현장평가 때 실제로 요구하는 서류와 답변 준비법을 다룹니다.'
      ]
    },
    '06-invention': {
      num: 6,
      id: '06-invention',
      cardKey: 'jobinv',
      name: '직무발명보상제도',
      title: '직무발명보상 인증 실습',
      sub: '실제 신청 절차 실습 가이드 (2026)',
      file: 'videos/06-invention.mp4',
      poster: 'videos/posters/06-invention.png',
      captions: 'videos/captions/06-invention.vtt',
      desc: '신청서가 아니라 운영 기록을 봅니다. 규정 30점, 보상 30점, 절차 40점. 70점을 넘기기 위해 무엇을 준비해야 하는지 순서대로 정리했습니다.',
      summary: [
        '규정 30점·보상내역 30점·절차 40점, 70점 이상이면 인증입니다.',
        '2년 이내 보상 실적이 없으면 신청 자체가 불가능합니다.',
        '등록료 70% 감면 등 인증 이후 실익과 준비 순서를 정리합니다.'
      ]
    }
  };

  var ORDER = ['01-lab', '02-rnd-dept', '03-venture', '04-innobiz', '05-mainbiz', '06-invention'];

  /* 카드(또는 카드 키)로 영상 찾기 */
  function forCard(cardKey) {
    for (var i = 0; i < ORDER.length; i++) {
      if (ITEMS[ORDER[i]].cardKey === cardKey) return ITEMS[ORDER[i]];
    }
    return null;
  }

  function watchUrl(id) {
    return BASE + 'video.html?id=' + encodeURIComponent(id);
  }

  w.KBZ_VIDEOS = {
    base: BASE,
    order: ORDER,
    items: ITEMS,
    forCard: forCard,
    get: function (id) { return ITEMS[id] || null; },
    url: watchUrl
  };
})(window);
