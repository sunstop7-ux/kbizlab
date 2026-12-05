/* 자동 생성 파일 — 직접 고치지 마세요.
 * 원본: docs/인증-신청-매뉴얼/기준데이터.json (sha256 7d112b50195bb8f7, asOf 2026-12-05)
 * 재생성: python3 work/인증자가진단/tools/sync-criteria.py
 */
window.KBIZ_CRITERIA_SHA = '7d112b50195bb8f7';
window.KBIZ_CRITERIA = {
 "meta": {
  "title": "5대 인증 신청 기준 데이터",
  "version": "1.0.0",
  "asOf": "2026-12-05",
  "owner": "KbizLab 강민수 기업성장연구소",
  "purpose": "인증 자가진단 툴(work/인증자가진단)과 인증 신청 매뉴얼(docs/인증-신청-매뉴얼)이 같은 숫자를 쓰도록 하는 단일 기준표.",
  "rules": [
   "요건 수치(임계값)는 공식 법령·고시에서 확인한 값만 넣는다. 확인하지 못한 값은 넣지 않는다.",
   "가중치(weight)는 공식 배점이 공개된 직무발명보상만 공식 배점을 그대로 쓰고, 나머지는 KbizLab 자체 가중치다. 화면에 '자체 가중치'임을 표시한다.",
   "기준을 바꾸면 이 파일만 고치고 tools/sync-criteria.py 로 툴에 반영한다(양쪽 숫자 불일치 방지)."
  ],
  "changelog": [
   {
    "date": "2026-12-05",
    "change": "최초 작성. SUITE data.js의 폐지 요건 2건 교정(벤처 연구개발유형 연구전담요원 3명·10%, 기업부설연구소 연구개발비 1%)."
   }
  ]
 },
 "scale": {
  "A": 85,
  "B": 70,
  "C": 50,
  "D": 0,
  "labels": {
   "A": "요건 대부분 충족",
   "B": "신청 가능권",
   "C": "보완 필요",
   "D": "기반부터 준비"
  }
 },
 "certifications": {
  "lab": {
   "key": "lab",
   "name": "기업부설연구소",
   "shortName": "연구소",
   "position": 1,
   "sub": "기업부설연구소·연구개발전담부서 인정",
   "law": "기업부설연구소등의 연구개발 지원에 관한 법률 §7, 시행령 §6",
   "org": "과학기술정보통신부 · 한국산업기술진흥협회(KOITA) · 연구소·전담부서 신고관리시스템(rnd.or.kr)",
   "term": "인정 후 계속(만료 없음) · 명칭·소재지·연구분야 변경 시 30일 내 변경신고 · 매년 연구개발 실적 제출",
   "fee": "수수료 없음(온라인 신고)",
   "note": "선설립·후신고. 인정기준은 ① 기업 규모별 연구전담요원 수 ② 연구공간·기자재·부대시설. 2026-02-01 시행 신법에는 연구개발비 비율 요건이 없습니다. 2026 업무편람(산기협 2026-03-12) 대조: 분리구역 50㎡ 허용 대상에 정보서비스·SW업종 대기업·중견기업의 전담부서가 포함되고, 연구공간은 바닥 2m 이상 벽체(이동벽체 포함)도 인정됩니다. 서류 보완기간은 10일(휴일 포함)이며 미보완 시 반려됩니다.",
   "links": [
    {
     "label": "연구소·전담부서 신고관리시스템",
     "url": "https://www.rnd.or.kr/user/info/outline.do"
    },
    {
     "label": "관련법규(법률·시행령·시행규칙)",
     "url": "https://www.rnd.or.kr/user/info/law.do"
    },
    {
     "label": "신고요령(법제처)",
     "url": "https://www.law.go.kr/LSW/lsSc.do?query=%EA%B8%B0%EC%97%85%EB%B6%80%EC%84%A4%EC%97%B0%EA%B5%AC%EC%86%8C%EC%99%80%EC%97%B0%EA%B5%AC%EA%B0%9C%EB%B0%9C%EC%A0%84%EB%8B%B4%EB%B6%80%EC%84%9C%EC%8B%A0%EA%B3%A0%EC%9A%94%EB%A0%B9"
    }
   ],
   "apply": {
    "steps": [
     {
      "name": "연구공간·인력 갖추기(선설립)",
      "period": "2~4주(준비 상태에 따라)"
     },
     {
      "name": "온라인 자가진단 체크리스트 통과(8문항)",
      "period": "10분 — 통과해야 설립신고 가능"
     },
     {
      "name": "온라인 신고·서류 제출",
      "period": "1일"
     },
     {
      "name": "서류검토·보완",
      "period": "보완 요청 후 10일 이내(휴일 포함) · 미보완 시 반려"
     },
     {
      "name": "인정서 발급",
      "period": "접수·보완 완료 후"
     }
    ],
    "docs": [
     "기업부설연구소 인정 신청서",
     "연구개발활동 개요서",
     "연구 기자재 현황",
     "연구개발인력 현황",
     "기업·연구소 조직도",
     "연구소가 위치한 층 전체 도면 및 내부 도면(현판·내부 사진 포함)",
     "안전 관련 예산 명세서·보험 가입증명(연구전담요원 10명 이상)",
     "중소기업 기준검토표 또는 부가세 신고서(서비스 분야)",
     "연구원·교원 창업 증빙(해당 시)·중견기업 증빙(해당 시)"
    ],
    "timing": [
     {
      "k": "접수",
      "v": "연중 상시(온라인)"
     },
     {
      "k": "유효",
      "v": "인정 후 계속(변경 시 신고)"
     },
     {
      "k": "처리",
      "v": "접수일부터 10일 이내(보완기간 제외)"
     },
     {
      "k": "갱신",
      "v": "인정서 만료 개념 없음 · 실태조사 대응"
     }
    ],
    "fee": "별도 수수료 없음(온라인 신고) — 접수 화면 확인"
   },
   "benefits": [
    "연구·인력개발비 세액공제(일반 25%)",
    "연구보조비 비과세(월 20만원)",
    "취득세·재산세 60% 경감(2028-12-31까지)",
    "병역특례 전문연구요원 지정",
    "정부 R&D 과제 신청 자격"
   ],
   "eval": {
    "total": 0,
    "pass": "인정요건 심사",
    "items": [],
    "note": "점수 없이 인적·시설 요건을 심사합니다. 연구전담요원 자격(전공·자격·경력)은 시행규칙 §2 기준입니다."
   },
   "verifiedAt": "2026-12-05",
   "sourceUrls": [
    "https://www.rnd.or.kr/user/info/outline.do",
    "https://www.rnd.or.kr/user/newly/requirements.do",
    "https://law.go.kr/lsLinkCommonInfo.do?lsJoLnkSeq=1033244831",
    "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EA%B8%B0%EC%97%85%EB%B6%80%EC%84%A4%EC%97%B0%EA%B5%AC%EC%86%8C%EC%99%80%EC%97%B0%EA%B5%AC%EA%B0%9C%EB%B0%9C%EC%A0%84%EB%8B%B4%EB%B6%80%EC%84%9C%EC%8B%A0%EA%B3%A0%EC%9A%94%EB%A0%B9"
   ],
   "gates": [],
   "items": [
    {
     "id": "l_staff",
     "name": "연구전담요원 수(규모별 기준)",
     "weight": 35,
     "kind": "labStaff",
     "law": "기업부설연구소법 시행령 §6①1",
     "basis": "벤처기업 2명 · 연구원·교원 창업기업 2명 · 소기업 3명(창업 3년까지 2명, 자격 갖춘 대표이사 겸직 허용) · 중기업 5명(소→중 1년 유예 3명) · 해외소재 연구소 5명 · 중견기업 7명 · 대기업 10명 · 연구개발전담부서 1명 (2026 업무편람 p.10, 영 §6①)",
     "partial": true,
     "priority": 1,
     "howto": "연구개발 외 업무를 겸하지 않는 연구전담요원을 상시 확보합니다. 부족하면 채용 또는 전담 전환으로 채웁니다."
    },
    {
     "id": "l_qualified",
     "name": "연구전담요원 자격 충족 인원",
     "weight": 15,
     "kind": "labQualified",
     "law": "기업부설연구소법 시행규칙 §2④",
     "basis": "자연계 학사 이상 또는 기술·기능분야 기사 이상(중소기업은 전문학사+경력 2년, 산업기사+경력 2년 등 추가 인정)",
     "partial": true,
     "priority": 2,
     "howto": "자격 미달 인원은 학위·자격·경력 증빙으로 대체 인정 여부를 확인합니다."
    },
    {
     "id": "l_space",
     "name": "독립된 연구공간(벽체·별도 출입문)",
     "weight": 25,
     "kind": "labSpace",
     "law": "기업부설연구소법 시행규칙 §2②1",
     "basis": "고정 벽체와 별도 출입문으로 구분 · 천장까지 벽체가 어려우면 바닥 2m 이상 벽체(분리·이동벽체 포함) 허용 · 50㎡ 이하 분리구역은 소기업·중기업·연구원·교원 창업기업·벤처기업과 정보서비스·SW업종 대기업·중견기업의 전담부서만 인정 · 주거용·가건물 불가 (규칙 §2②1, 2026 업무편람 p.10·28)",
     "partial": true,
     "priority": 1,
     "howto": "연구 전용실을 확보하고 현판·내부 사진·도면을 준비합니다."
    },
    {
     "id": "l_equip",
     "name": "연구전용 기자재·부대시설",
     "weight": 10,
     "kind": "bool",
     "field": "labEquip",
     "law": "기업부설연구소법 시행규칙 §2②③",
     "basis": "연구개발에 직접 사용하는 기계·기구·재료를 연구공간 안에 보유",
     "priority": 3,
     "howto": "연구용 장비·소프트웨어 목록과 사진, 구입 증빙을 정리합니다."
    },
    {
     "id": "l_support",
     "name": "연구 외 업무 전담 상시 종업원",
     "weight": 5,
     "kind": "bool",
     "field": "labSupportStaff",
     "law": "기업부설연구소법 시행령 §9①",
     "basis": "연구전담요원이 연구에 전념할 수 있도록 생산·판매·영업 인력을 별도로 둘 것",
     "priority": 4,
     "howto": "연구원이 영업·생산을 겸하지 않도록 조직도를 정리합니다."
    },
    {
     "id": "l_legal",
     "name": "건축물 적법(주거용·가건물 아님)",
     "weight": 10,
     "kind": "bool",
     "field": "labLegalBuilding",
     "law": "기업부설연구소법 §9②",
     "basis": "단독주택·공동주택·미허가 건물·가건물에는 설치 불가",
     "priority": 2,
     "howto": "건축물대장상 용도가 근린생활시설·공장·업무시설 등인지 확인합니다."
    }
   ],
   "readyRule": [
    "l_staff",
    "l_space"
   ],
   "video": {
    "youtubeId": "",
    "title": "기업부설연구소 설립, 3가지만 갖추면 됩니다",
    "summary": [
     "연구전담요원은 기업 규모에 따라 2~10명, 소기업은 3명(창업 3년까지 2명)입니다.",
     "독립된 연구공간과 전용 기자재가 핵심이고, 주거용 건물은 인정되지 않습니다.",
     "인정 후 세액공제·병역특례·지방세 감면까지 이어지는 흐름을 정리합니다."
    ]
   },
   "manual": {
    "md": "01-기업부설연구소.md",
    "prefix": "01-"
   }
  },
  "venture": {
   "key": "venture",
   "name": "벤처기업",
   "shortName": "벤처",
   "position": 2,
   "sub": "벤처기업확인 (벤처기업육성법 §2의2)",
   "law": "벤처기업육성에 관한 특별법 §2의2, 시행령 §2의3, 벤처기업확인요령(고시 제2026-68호, 2026-08-20 시행)",
   "org": "중소벤처기업부 · 벤처기업협회(벤처기업확인기관) · 벤처확인종합관리시스템",
   "term": "유효기간 3년(확인일부터) · 만료 6개월 전부터 재확인 신청",
   "fee": "25만원(기업부담 15만＋정부보조 10만) — 2026-12-01 수수료 지원체계 변경 공지, 변경 후 금액은 접수 화면 확인 필요",
   "note": "유형은 벤처투자·연구개발·혁신성장·예비벤처 4가지입니다. 연구개발유형은 연구조직 보유와 직전 4분기 연구개발비(5천만원 이상, 업종별 매출 대비 비율)로 판정하고, 마지막에 성장성 평가(현장실사)를 통과해야 합니다.",
   "links": [
    {
     "label": "벤처확인종합관리시스템",
     "url": "https://www.smes.go.kr/venturein/home/viewHome"
    },
    {
     "label": "제도 변경 안내(확인절차·유효기간)",
     "url": "https://www.smes.go.kr/venturein/institution/changesGuide"
    },
    {
     "label": "확인요령·법령(법제처)",
     "url": "https://www.law.go.kr/LSW/lsSc.do?query=%EB%B2%A4%EC%B2%98%EA%B8%B0%EC%97%85%EC%9C%A1%EC%84%B1%EC%97%90%20%EA%B4%80%ED%95%9C%20%ED%8A%B9%EB%B3%84%EC%A1%B0%EC%B9%98%EB%B2%95"
    }
   ],
   "apply": {
    "steps": [
     {
      "name": "유형 선택·회원가입",
      "period": "당일",
      "detail": "연구개발·벤처투자·혁신성장 중 1개 유형 선택"
     },
     {
      "name": "신청서 작성·서류 제출",
      "period": "1~3일",
      "detail": "유형별 증빙 업로드"
     },
     {
      "name": "수수료 납부·접수",
      "period": "납부 즉시 접수"
     },
     {
      "name": "전문평가기관 평가·현장실사",
      "period": "통상 2~4주"
     },
     {
      "name": "벤처기업확인위원회 심의",
      "period": "월 1~2회"
     },
     {
      "name": "확인서 발급",
      "period": "접수일부터 30일 이내(1회 20일 연장)"
     }
    ],
    "docs": [
     "사업자등록증명",
     "직전 4분기 재무제표·매출 증빙",
     "연구개발비 명세서(연구개발유형)",
     "연구전담요원 명부·4대보험 가입자 명부",
     "기업부설연구소·전담부서 인정서(해당 시)",
     "투자계약서·납입증명(벤처투자유형)",
     "주주명부·정관(지분 요건 확인)"
    ],
    "docsNote": "유형·확인기관별로 제출서류가 달라 신청 화면의 안내를 우선합니다.",
    "timing": [
     {
      "k": "접수",
      "v": "연중 상시(유형별 접수 일정은 시스템 공지)"
     },
     {
      "k": "유효기간",
      "v": "확인일로부터 3년"
     },
     {
      "k": "재확인",
      "v": "만료 6개월 전부터 신청(공백 없이 이어가려면 만료 전 승인 완료)"
     }
    ],
    "fee": "25만원(기업부담 15만＋정부보조 10만) — 2026-12-01 수수료 지원체계 변경 공지, 변경 후 금액 확인 필요"
   },
   "benefits": [
    "정책자금 우대(융자 한도·금리)",
    "기술보증기금 보증 한도 우대",
    "주식매수선택권 부여 한도 확대",
    "벤처기업 M&A·주식양도 특례",
    "연구·인력개발비 세액공제 가산"
   ],
   "eval": {
    "total": 0,
    "pass": "평가위원회 종합평가",
    "items": [],
    "note": "유형별 평가표·배점은 공개되지 않으며 확인기관이 평가위원회 심의로 판정합니다. 이 화면은 요건 충족 여부만 봅니다."
   },
   "verifiedAt": "2026-12-05",
   "sourceUrls": [
    "https://www.smes.go.kr/venturein/institution/requireGuide?rgCd=B",
    "https://www.smes.go.kr/venturein/institution/changesGuide",
    "https://www.mss.go.kr/common/board/Download.do?bcIdx=1070592&cbIdx=127&streFileNm=d4b8e016-0102-447e-9b25-f93a5d604252.pdf",
    "https://fiel.kr/certification/venture-certification-rnd-type-requirements/"
   ],
   "gates": [
    {
     "id": "v_sme",
     "name": "중소기업 기본요건",
     "kind": "sme",
     "field": "smeOk",
     "law": "중소기업기본법 §2, 시행령 §3",
     "failMsg": "중소기업이 아니면 벤처기업확인을 받을 수 없습니다."
    },
    {
     "id": "v_industry",
     "name": "제외 업종 아님",
     "kind": "bool",
     "field": "excludedIndustryOk",
     "law": "벤처기업육성법 시행령 §2의4",
     "failMsg": "시행령 별표1 제외 업종이면 신청할 수 없습니다."
    }
   ],
   "items": [],
   "variants": [
    {
     "key": "rnd",
     "name": "연구개발유형",
     "note": "연구조직 + 연구개발비로 판정",
     "items": [
      {
       "id": "vr_org",
       "name": "연구조직 보유(연구소·전담부서·창작연구소)",
       "weight": 25,
       "kind": "bool",
       "field": "researchOrg",
       "law": "벤처기업육성법 §2의2①2나",
       "basis": "기업부설연구소·연구개발전담부서·기업부설창작연구소·창작전담부서 중 1개",
       "priority": 1,
       "howto": "연구소가 없다면 먼저 기업부설연구소(또는 전담부서) 인정을 받습니다."
      },
      {
       "id": "vr_amount",
       "name": "직전 4분기 연구개발비 5천만원 이상",
       "weight": 20,
       "kind": "gte",
       "field": "rndCost",
       "th": 50000000,
       "unit": "원",
       "law": "벤처기업확인요령 §3",
       "basis": "확인 요청일이 속한 분기의 직전 4개 분기 합계",
       "partial": true,
       "priority": 1,
       "howto": "인건비·재료비·위탁개발비 등 산정기준표상 연구개발비로 집계합니다."
      },
      {
       "id": "vr_ratio",
       "name": "업종별 연구개발비 비율 충족",
       "weight": 30,
       "kind": "ventureRndRatio",
       "law": "벤처기업확인요령 별표1",
       "basis": "총매출 대비 5~10%(업종·매출 구간별). 창업 3년 미만은 비율 기준 미적용",
       "partial": true,
       "priority": 1,
       "howto": "업종과 매출 구간을 확인해 목표 비율을 계산합니다. 아래 업종별 기준표를 참고하십시오."
      },
      {
       "id": "vr_growth",
       "name": "성장성 평가 대비(사업계획·제품 경쟁력)",
       "weight": 25,
       "kind": "selfEval",
       "law": "벤처기업육성법 시행령 §2의3⑧",
       "basis": "전문평가기관 현장실사 — 제품·서비스 경쟁력, 시장성, 사업계획 적절성",
       "priority": 2,
       "subs": [
        {
         "id": "bizPlan",
         "label": "사업계획서(시장·자금운용 계획 포함) 보유"
        },
        {
         "id": "productCompetitive",
         "label": "제품·서비스 경쟁력 소개자료 보유"
        },
        {
         "id": "growthEvidence",
         "label": "매출·고객 증가 등 성장 증빙 보유"
        }
       ]
      }
     ]
    },
    {
     "key": "inv",
     "name": "벤처투자유형",
     "note": "적격 투자기관 유치 실적으로 판정",
     "items": [
      {
       "id": "vi_amount",
       "name": "적격 투자기관 누적 투자 5천만원 이상",
       "weight": 30,
       "kind": "gte",
       "field": "investedAmount",
       "th": 50000000,
       "unit": "원",
       "law": "벤처기업육성법 §2의2①1, 확인요령 §7",
       "basis": "창업투자회사·유한회사 등 적격 투자기관으로부터 받은 투자",
       "partial": true,
       "priority": 1,
       "howto": "투자계약서·납입증명·주주명부로 확인합니다."
      },
      {
       "id": "vi_capital",
       "name": "자본금 대비 투자금액 10% 이상",
       "weight": 30,
       "kind": "ventureInvestRatio",
       "law": "벤처기업육성법 §2의2①1",
       "basis": "투자금액 ÷ 자본금 ≥ 10%",
       "partial": true,
       "priority": 1,
       "howto": "자본금이 크면 투자 비율이 낮아집니다. 자본금과 투자액을 함께 확인합니다."
      },
      {
       "id": "vi_growth",
       "name": "성장성 평가 대비(사업계획·제품 경쟁력)",
       "weight": 40,
       "kind": "selfEval",
       "law": "벤처기업육성법 시행령 §2의3⑧",
       "basis": "현장실사 평가",
       "priority": 2,
       "subs": [
        {
         "id": "bizPlan",
         "label": "사업계획서(시장·자금운용 계획 포함) 보유"
        },
        {
         "id": "productCompetitive",
         "label": "제품·서비스 경쟁력 소개자료 보유"
        },
        {
         "id": "growthEvidence",
         "label": "매출·고객 증가 등 성장 증빙 보유"
        }
       ]
      }
     ]
    },
    {
     "key": "growth",
     "name": "혁신성장유형",
     "note": "평가위원회 종합심사 — 정량 요건 없음",
     "items": [
      {
       "id": "vg_innov",
       "name": "혁신성장성 자기진단",
       "weight": 55,
       "kind": "selfEval",
       "law": "벤처기업확인요령 §11",
       "basis": "평가위원회 심사(공개 배점 없음)",
       "priority": 1,
       "subs": [
        {
         "id": "productCompetitive",
         "label": "제품·서비스 혁신성 소개자료 보유"
        },
        {
         "id": "growthEvidence",
         "label": "시장 성장성·매출 증가 증빙 보유"
        },
        {
         "id": "bizPlan",
         "label": "사업계획서 보유"
        }
       ]
      },
      {
       "id": "vg_ip",
       "name": "기술·지식재산 기반",
       "weight": 45,
       "kind": "patentsAny",
       "law": "벤처기업확인요령 §11",
       "basis": "특허·실용신안·인증 등 기술 기반 보유",
       "priority": 2,
       "howto": "등록 특허·실용신안, 기술평가 등급, 정부 R&D 수행 이력을 정리합니다."
      }
     ]
    }
   ],
   "industryRndTable": {
    "note": "벤처기업확인요령 [별표1] 업종별 연구개발 투자비율 (고시 제2026-68호, 2026-08-20). 매출액 구간별 기준.",
    "rows": [
     {
      "key": "sw",
      "label": "소프트웨어 개발·공급, 컴퓨터 프로그래밍·SI, 정보서비스업",
      "r": [
       0.1,
       0.08,
       0.08
      ]
     },
     {
      "key": "medical",
      "label": "의료·정밀·광학기기 및 시계",
      "r": [
       0.08,
       0.07,
       0.06
      ]
     },
     {
      "key": "machinery",
      "label": "기계 및 장비 제조(사무용 제외), 통신업",
      "r": [
       0.07,
       0.05,
       0.05
      ]
     },
     {
      "key": "pharma",
      "label": "의약품",
      "r": [
       0.06,
       0.06,
       0.06
      ]
     },
     {
      "key": "computer",
      "label": "컴퓨터·주변장치, 사무용 기계 및 장비",
      "r": [
       0.06,
       0.06,
       0.05
      ]
     },
     {
      "key": "electric",
      "label": "전기장비, 반도체 및 전자부품",
      "r": [
       0.06,
       0.05,
       0.05
      ]
     },
     {
      "key": "other",
      "label": "기타 제조업, 도매·소매업, 인터넷산업, 기타산업",
      "r": [
       0.05,
       0.05,
       0.05
      ]
     }
    ],
    "brackets": [
     {
      "label": "매출 50억원 미만",
      "max": 5000000000
     },
     {
      "label": "50억~100억원 미만",
      "max": 10000000000
     },
     {
      "label": "100억원 이상",
      "max": null
     }
    ]
   },
   "readyRule": [],
   "video": {
    "youtubeId": "",
    "title": "벤처기업확인, 유형 3개 중 우리 회사는 어디인가",
    "summary": [
     "벤처투자·연구개발·혁신성장 유형의 판정 기준을 나란히 비교합니다.",
     "연구개발유형은 연구소 보유 + 직전 4분기 연구개발비(5천만원·업종별 비율)로 결정됩니다.",
     "확인서는 접수일부터 30일 이내, 유효기간은 3년입니다."
    ]
   },
   "manual": {
    "md": "02-벤처기업-인증.md",
    "prefix": "02-"
   }
  },
  "innobiz": {
   "key": "innobiz",
   "name": "이노비즈",
   "shortName": "이노비즈",
   "position": 3,
   "sub": "기술혁신형 중소기업 (Inno-Biz)",
   "law": "중소기업 기술혁신 촉진법 §15, 기술혁신형 중소기업(Inno-Biz) 제도 운영규정(고시 제2026-44호, 2026-06-22)",
   "org": "중소벤처기업부 · 지방중소벤처기업청 · 기술보증기금(현장평가)",
   "term": "유효기간 3년(확인서 발급일부터) · 만료 90~35일 전 연장 신청 권장",
   "fee": "신규 77만원 · 연장 44만원 (부가세 포함) — 공고별 확인",
   "note": "업력 3년 이상 + 자가진단 650점을 넘겨야 신청할 수 있고, 현장평가에서 기술혁신시스템 700점 이상·기술평가 B등급 이상을 받아야 선정됩니다.",
   "links": [
    {
     "label": "이노비즈 신규신청 절차",
     "url": "https://www.innobiz.net/authen/authen2_1.asp"
    },
    {
     "label": "이노비즈 제도소개·선정기준",
     "url": "https://innobiz.net/authen/authen1.asp"
    },
    {
     "label": "운영규정 원문(법제처)",
     "url": "https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000229476"
    }
   ],
   "apply": {
    "steps": [
     {
      "name": "기업등록·재무제표 입력",
      "period": "1일"
     },
     {
      "name": "온라인 자가진단",
      "period": "1일",
      "detail": "650점 이상이어야 현장평가 신청 가능"
     },
     {
      "name": "기술사업계획서 제출·수수료 납부",
      "period": "납부 후 7일 내 세금계산서"
     },
     {
      "name": "기보 현장평가",
      "period": "신청일부터 21일(서류·일정 사유로 최대 90일)"
     },
     {
      "name": "지방중소벤처기업청 확인서 발급",
      "period": "평가결과 등록 후 7일"
     }
    ],
    "docs": [
     "사업자등록증(명원) 사본",
     "법인등기부등본(1개월 이내, 개인사업자 생략)",
     "주주명부·회사 조직도",
     "표준재무제표증명원(최근 3개년)",
     "부가가치세 과세표준증명원(3년~직전 분기)",
     "국세·지방세 납세증명서(1개월 이내)",
     "4대보험 완납증명서·사업장 가입자 명부",
     "지식재산권 등록원부",
     "기업부설연구소·전담부서 인정서 및 연구개발인력 현황",
     "기업 소개(IR) 자료·기타 인증·수상 증빙(권장)"
    ],
    "timing": [
     {
      "k": "접수",
      "v": "연중 상시(신청 후 90일 내 수수료 미납 시 취소)"
     },
     {
      "k": "유효기간",
      "v": "확인서 발급일로부터 3년"
     },
     {
      "k": "연장 신청",
      "v": "만료 90~35일 전 권장(34일 전~만료 후 30일은 효력 단절, 만료 30일 후 신규)"
     }
    ],
    "fee": "신규 77만원 · 연장 44만원 (부가세 포함)"
   },
   "benefits": [
    "정책자금 우선 지원·금리 우대",
    "기술보증 한도 상향",
    "병역특례·연구소 인력 지원 가점",
    "공공구매 신인도 가점",
    "R&D 과제 신청 가점"
   ],
   "eval": {
    "total": 1000,
    "pass": "기술혁신시스템 700점 이상 + 개별기술평가 B등급 이상",
    "items": [
     {
      "name": "기술혁신능력",
      "points": 0
     },
     {
      "name": "기술사업화능력",
      "points": 0
     },
     {
      "name": "기술혁신경영능력",
      "points": 0
     },
     {
      "name": "기술혁신성과",
      "points": 0
     }
    ],
    "note": "4개 분야 60개 내외 항목, 1,000점 만점(분야별 배점은 업종별 평가지표로 공고). 자가진단 650점 → 현장평가 700점 → AAA(900↑)·AA(800↑)·A(700↑) 등급."
   },
   "verifiedAt": "2026-12-05",
   "sourceUrls": [
    "https://www.innobiz.net/authen/authen1.asp",
    "https://www.law.go.kr/LSW/flDownload.do?flSeq=166078751",
    "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EA%B8%B0%EC%88%A0%ED%98%81%EC%8B%A0%ED%98%95%20%EC%A4%91%EC%86%8C%EA%B8%B0%EC%97%85%28Inno-Biz%29%20%EC%A0%9C%EB%8F%84%20%EC%9A%B4%EC%98%81%EA%B7%9C%EC%A0%95"
   ],
   "gates": [
    {
     "id": "i_sme",
     "name": "중소기업",
     "kind": "sme",
     "field": "smeOk",
     "law": "중소기업기본법 §2",
     "failMsg": "중소기업만 신청할 수 있습니다."
    },
    {
     "id": "i_age",
     "name": "업력 3년 이상",
     "kind": "age",
     "field": "openDate",
     "th": 3,
     "law": "Inno-Biz 운영규정 §3①",
     "failMsg": "업력 3년 미만이면 신청할 수 없습니다(개인기업은 사업개시일, 법인은 회사성립일 기준)."
    },
    {
     "id": "i_industry",
     "name": "신청 대상 업종",
     "kind": "bool",
     "field": "excludedIndustryOk",
     "law": "Inno-Biz 운영규정 §3①·별표2",
     "failMsg": "별표2 제외 업종이면 신청할 수 없습니다."
    }
   ],
   "items": [
    {
     "id": "i_clean",
     "name": "신용·법령 위반 제한 항목 없음",
     "weight": 25,
     "kind": "bool",
     "field": "cleanRecord",
     "law": "Inno-Biz 운영규정 §3②",
     "basis": "연체·국세체납, 어음거래정지, 파산·회생, 체불명단·산재공표·공정거래 시정명령·보조금 참여제한(최근 3년)",
     "priority": 1,
     "howto": "국세·지방세 납세증명서와 신용정보조회서로 확인합니다."
    },
    {
     "id": "i_lab",
     "name": "기업부설연구소·전담부서 보유",
     "weight": 20,
     "kind": "bool",
     "field": "researchOrg",
     "law": "Inno-Biz 평가지표(기술혁신능력)",
     "basis": "연구조직·연구인력은 기술혁신능력 배점의 핵심",
     "priority": 2,
     "howto": "연구소가 없으면 기술혁신능력 점수를 확보하기 어렵습니다. 먼저 연구소 인정을 검토합니다."
    },
    {
     "id": "i_ip",
     "name": "지식재산권 보유",
     "weight": 15,
     "kind": "gte",
     "field": "patents",
     "th": 1,
     "unit": "건",
     "law": "Inno-Biz 평가지표(기술혁신성과)",
     "basis": "특허·실용신안 등 등록 지식재산",
     "priority": 2,
     "howto": "등록원부를 준비하고, 출원만 된 건은 등록 전까지 별도 표기합니다."
    },
    {
     "id": "i_rnd",
     "name": "연구개발비 비율 3% 이상(참고)",
     "weight": 15,
     "kind": "rndRatio",
     "field": "rndCost",
     "th": 0.03,
     "law": "Inno-Biz 평가지표(기술혁신경영)",
     "basis": "매출 대비 연구개발 투자 — 공식 커트라인이 아니라 평가 배점 요소",
     "partial": true,
     "priority": 3,
     "howto": "연구개발비 명세를 정리해 투자 실적을 증빙합니다."
    },
    {
     "id": "i_plan",
     "name": "기술사업계획서 준비",
     "weight": 15,
     "kind": "bool",
     "field": "bizPlan",
     "law": "Inno-Biz 운영규정 §7",
     "basis": "신청 시 기술사업계획서 제출 필수",
     "priority": 2,
     "howto": "기술 개요·차별성·시장·사업화 계획 순으로 10~15장 분량을 준비합니다."
    },
    {
     "id": "i_grade",
     "name": "기술평가등급 B 이상 확보 가능성(참고)",
     "weight": 10,
     "kind": "bool",
     "field": "creditGradeOk",
     "law": "Inno-Biz 운영규정 §11①",
     "basis": "기술보증기금 기술평가 B등급 이상 필요",
     "priority": 3,
     "howto": "기술보증기금 사전 상담으로 등급 가능성을 먼저 확인합니다."
    }
   ],
   "readyRule": [
    "i_clean"
   ],
   "video": {
    "youtubeId": "",
    "title": "이노비즈 700점, 어디서 갈리나",
    "summary": [
     "자가진단 650점 → 현장평가 700점 → 기술평가 B등급의 3단 관문을 설명합니다.",
     "기술혁신능력·사업화능력·경영능력·성과 4개 분야 배점 구조를 짚습니다.",
     "연구소·특허·연구개발비가 어느 항목 점수로 연결되는지 보여줍니다."
    ]
   },
   "manual": {
    "md": "03-이노비즈.md",
    "prefix": "03-"
   }
  },
  "mainbiz": {
   "key": "mainbiz",
   "name": "메인비즈",
   "shortName": "메인비즈",
   "position": 4,
   "sub": "경영혁신형 중소기업 (Main-Biz)",
   "law": "중소기업 기술혁신 촉진법 §15, 경영혁신형 중소기업(Main-Biz) 제도 운영규정(고시 제2026-45호, 2026-06-22)",
   "org": "중소벤처기업부 · (사)한국경영혁신중소기업협회 · 신용보증기금·기술보증기금·KPC(현장평가)",
   "term": "유효기간 3년 · 만료 90일 전부터 만료 후 30일까지 연장 신청",
   "fee": "신규 55만원 · 연장 44만원 (부가세 포함)",
   "note": "업력 3년 이상 + 온라인 자가진단 600점 이상 → 현장평가 700점 이상(1,000점 만점). 부채비율 1,000% 이상이거나 완전자본잠식이면 신청할 수 없습니다.",
   "links": [
    {
     "label": "메인비즈 인증시스템",
     "url": "https://www.smes.go.kr/mainbiz/main.do"
    },
    {
     "label": "절차 및 방법·현장평가 준비자료",
     "url": "https://www.smes.go.kr/mainbiz/usr/mainbizInfo/mainbizGuide.do"
    },
    {
     "label": "운영규정·평가지표(법제처)",
     "url": "https://www.law.go.kr/LSW/lsSc.do?query=%EA%B2%BD%EC%98%81%ED%98%81%EC%8B%A0%ED%98%95%20%EC%A4%91%EC%86%8C%EA%B8%B0%EC%97%85%20%EC%9A%B4%EC%98%81%EA%B7%9C%EC%A0%95"
    }
   ],
   "apply": {
    "steps": [
     {
      "name": "기업등록·재무사항 입력",
      "period": "1일"
     },
     {
      "name": "온라인 자가진단(600점 이상)",
      "period": "1일"
     },
     {
      "name": "현장평가 신청·수수료 납부",
      "period": "신규 55만·연장 44만"
     },
     {
      "name": "현장평가(신보·기보·KPC)",
      "period": "신청 후 3주 이내(700점 이상)"
     },
     {
      "name": "지방중소벤처기업청 승인",
      "period": "결과 입력 후 7일 이내"
     },
     {
      "name": "확인서 발급(중소벤처24)",
      "period": "승인 즉시"
     }
    ],
    "docs": [
     "법인등기부등본(말소사항 포함)",
     "신용정보조회서",
     "표준재무제표증명원(최근 3년)",
     "사업장 산업재해율 조회 결과(제조·건설업)",
     "기업 소개자료·조직도",
     "경영계획서(중장기·월별)",
     "사내 기술·생산 표준화 자료(QC·지침서)",
     "고객관리 매뉴얼",
     "기업 경영방침·사내규정"
    ],
    "timing": [
     {
      "k": "접수",
      "v": "연중 상시(온라인)"
     },
     {
      "k": "유효기간",
      "v": "시작일로부터 3년"
     },
     {
      "k": "연장",
      "v": "만료 전 재신청·재평가(3~4주 소요)"
     }
    ],
    "fee": "신규 55만원 · 연장 44만원 (부가세 포함)"
   },
   "benefits": [
    "정책자금·보증 우대",
    "공공입찰 신인도 가점",
    "판로·수출 지원사업 가점",
    "컨설팅 바우처 우선"
   ],
   "eval": {
    "total": 1000,
    "pass": "자사진단 600점 이상 + 현장평가 700점 이상",
    "items": [
     {
      "name": "경영혁신인프라 — 리더십·혁신전략·경영자원·성과관리",
      "points": 350
     },
     {
      "name": "경영혁신활동 — 조직·제품서비스·프로세스·마케팅",
      "points": 400
     },
     {
      "name": "경영혁신성과 — 비재무성과·재무성과",
      "points": 250
     }
    ],
    "note": "업종별 5개 평가지표(제조·건설·도소매·일반서비스·지식서비스)로 세부 배점이 달라집니다. 인증시스템에서 평가지표를 내려받아 대조하세요."
   },
   "verifiedAt": "2026-12-05",
   "sourceUrls": [
    "https://www.smes.go.kr/mainbiz/usr/mainbizInfo/descriptMainbiz.do",
    "https://www.smes.go.kr/mainbiz/usr/mainbizInfo/mainbizGuide.do",
    "https://www.law.go.kr/%ED%96%89%EC%A0%95%EA%B7%9C%EC%B9%99/%EA%B2%BD%EC%98%81%ED%98%81%EC%8B%A0%ED%98%95%20%EC%A4%91%EC%86%8C%EA%B8%B0%EC%97%85%28Main-Biz%29%20%EC%A0%9C%EB%8F%84%20%EC%9A%B4%EC%98%81%EA%B7%9C%EC%A0%95"
   ],
   "gates": [
    {
     "id": "m_sme",
     "name": "중소기업",
     "kind": "sme",
     "field": "smeOk",
     "law": "중소기업기본법 §2",
     "failMsg": "중소기업만 신청할 수 있습니다."
    },
    {
     "id": "m_age",
     "name": "업력 3년 이상",
     "kind": "age",
     "field": "openDate",
     "th": 3,
     "law": "Main-Biz 운영규정 §3",
     "failMsg": "업력 3년 미만이면 신청할 수 없습니다."
    },
    {
     "id": "m_industry",
     "name": "제외 업종 아님",
     "kind": "bool",
     "field": "excludedIndustryOk",
     "law": "Main-Biz 운영규정 §3(별표 업종)",
     "failMsg": "불건전 게임·도박·담배·주류·숙박·주점 등 제외 업종입니다."
    },
    {
     "id": "m_debt",
     "name": "부채비율 1,000% 미만",
     "kind": "debtRatio",
     "th": 1000,
     "law": "Main-Biz 운영규정 §3(신청 제외)",
     "failMsg": "직전 사업연도 말 부채비율이 1,000% 이상이면 신청할 수 없습니다."
    },
    {
     "id": "m_capital",
     "name": "완전자본잠식 아님",
     "kind": "notInsolvent",
     "field": "equity",
     "law": "Main-Biz 운영규정 §3(신청 제외)",
     "failMsg": "자본총계가 0 이하(완전자본잠식)이면 신청할 수 없습니다."
    }
   ],
   "items": [
    {
     "id": "m_clean",
     "name": "신용·법령 위반 제한 항목 없음",
     "weight": 25,
     "kind": "bool",
     "field": "cleanRecord",
     "law": "Main-Biz 운영규정 §3(신청 제외)",
     "basis": "연체·체납, 어음거래정지, 파산·회생, 최근 3년 체불·산재공표·공정거래·보조금 제재",
     "priority": 1,
     "howto": "신용정보조회서·납세증명서로 사전 확인합니다."
    },
    {
     "id": "m_docs",
     "name": "경영혁신 문서화(규정·매뉴얼·표준)",
     "weight": 25,
     "kind": "bool",
     "field": "innovDocs",
     "law": "Main-Biz 평가지표(경영혁신인프라·활동)",
     "basis": "경영계획서·사내규정·QC지침·고객관리 매뉴얼 등",
     "priority": 1,
     "howto": "중장기 경영계획, 사내 표준, 고객 불만 처리 절차를 문서로 갖춥니다."
    },
    {
     "id": "m_growth",
     "name": "재무 성과(매출 성장·흑자)",
     "weight": 20,
     "kind": "selfEval",
     "law": "Main-Biz 평가지표(경영혁신성과 250점)",
     "basis": "성장성·수익성·안정성 — 최근 3년 실적",
     "priority": 2,
     "subs": [
      {
       "id": "growthEvidence",
       "label": "최근 3년 매출 성장(또는 유지) 증빙"
      },
      {
       "id": "profitOk",
       "label": "직전 사업연도 영업이익 흑자"
      }
     ]
    },
    {
     "id": "m_awards",
     "name": "인증·수상·특허 등 대외 성과",
     "weight": 15,
     "kind": "bool",
     "field": "awards",
     "law": "Main-Biz 평가지표",
     "basis": "기술·품질 인증, 수상, 지식재산 보유",
     "priority": 3,
     "howto": "보유 인증서·수상 내역을 한 장으로 정리합니다."
    },
    {
     "id": "m_fin",
     "name": "재무 안정성(부채비율·자본)",
     "weight": 15,
     "kind": "debtRatio",
     "th": 500,
     "law": "Main-Biz 평가지표(안정성)",
     "basis": "부채비율 500% 미만이면 안정성 배점 확보에 유리(자격 기준은 1,000% 미만)",
     "partial": true,
     "priority": 3,
     "howto": "차입금 만기 구조를 정리하고 재무제표 증명원을 준비합니다."
    }
   ],
   "readyRule": [],
   "video": {
    "youtubeId": "",
    "title": "메인비즈는 '기술'이 아니라 '경영혁신'을 봅니다",
    "summary": [
     "이노비즈와 무엇이 다른지, 평가 3개 영역(인프라 350·활동 400·성과 250)을 설명합니다.",
     "자가진단 600점 → 현장평가 700점, 부채비율 1,000%·자본잠식 제외 기준을 정리합니다.",
     "현장평가 때 실제로 요구하는 서류와 답변 준비법을 다룹니다."
    ]
   },
   "manual": {
    "md": "04-메인비즈.md",
    "prefix": "04-"
   }
  },
  "jobinv": {
   "key": "jobinv",
   "name": "직무발명보상제도",
   "shortName": "직무발명",
   "position": 5,
   "sub": "직무발명보상 우수기업 인증 (발명진흥법 §11의2)",
   "law": "발명진흥법 §11의2, 시행령 §6의6, 직무발명보상 우수기업 인증 운영요령",
   "org": "지식재산처 · 한국발명진흥회(2026년 수행기관)",
   "term": "유효기간 4년(시행령 §6의6④, 2026-08-04 개정) · 분기별 1회, 연 4회 신청",
   "fee": "수수료는 분기 공고문에서 확인",
   "note": "보상규정만 있으면 되는 제도가 아닙니다. 신청일부터 2년 이내 보상 실적이 있어야 하고, 규정 30점·보상내역 30점·절차 준수 40점으로 평가해 70점 이상이어야 인증됩니다.",
   "links": [
    {
     "label": "지식재산처 직무발명보상 우수기업 인증",
     "url": "https://www.kipo.go.kr/ko/kpoContentView.do?menuCd=SCD0200376"
    },
    {
     "label": "한국발명진흥회 직무발명 지원",
     "url": "https://www.kipa.org/ip-job/presentation/presentation01.jsp"
    },
    {
     "label": "운영요령 원문(법제처)",
     "url": "https://www.law.go.kr/LSW/admRulLsInfoP.do?admRulSeq=2100000266202"
    }
   ],
   "apply": {
    "steps": [
     {
      "name": "보상규정·실적 정비",
      "period": "2년 내 보상실적 확보"
     },
     {
      "name": "인증 신청(분기별)",
      "period": "2·5·8·10월 예정"
     },
     {
      "name": "접수·심의(한국발명진흥회)",
      "period": "신청마감일부터 60일 이내 통지"
     },
     {
      "name": "인증서 발급(지식재산처)",
      "period": "통지 후"
     },
     {
      "name": "이의신청(해당 시)",
      "period": "통지 후 15일 이내"
     }
    ],
    "docs": [
     "직무발명보상 우수기업 인증 신청서",
     "직무발명 보상규정(사규)",
     "2년 이내 보상 실적 증빙(지급 내역·결의서)",
     "규정에 따른 절차 운영 기록(협의·통지·이의)",
     "사업자등록증·중소·중견기업 확인서"
    ],
    "docsNote": "공고별 제출서식이 다를 수 있어 해당 분기 공고문을 확인하세요.",
    "timing": [
     {
      "k": "접수",
      "v": "분기별 1회, 연 4회(2·5·8·10월 예정)"
     },
     {
      "k": "유효기간",
      "v": "4년(2026년 개정, 종전 3년)"
     },
     {
      "k": "갱신",
      "v": "만료 전 재신청(분기 접수)"
     }
    ],
    "fee": "확인 필요(분기 공고문 확인)"
   },
   "benefits": [
    "특허·실용신안·디자인 우선심사",
    "4~9년차 등록료 추가 20% 감면(중소 50%·중견 30%에 추가)",
    "지식재산처 지원사업 가점(IP-R&D·사업화 R&D·우수발명품 우선구매 등)",
    "SGI서울보증 보험료 10% 할인·보증한도 확대·무상 컨설팅",
    "참괜찮은강소기업 플랫폼 공개(인재 유치)"
   ],
   "eval": {
    "total": 100,
    "pass": "심의위원회 70점 이상",
    "items": [
     {
      "name": "직무발명에 관한 규정",
      "points": 30
     },
     {
      "name": "직무발명 보상실적(보상내역)",
      "points": 30
     },
     {
      "name": "규정에 따른 절차의 준수",
      "points": 40
     }
    ],
    "note": "지식재산처 고시 운영요령(2025-4호) 기준. 70점 심의는 기관 평가입니다."
   },
   "verifiedAt": "2026-12-05",
   "sourceUrls": [
    "https://www.kipo.go.kr/ko/kpoContentView.do?menuCd=SCD0200376",
    "https://www.kipa.org/ip-job/presentation/presentation01.jsp",
    "https://www.law.go.kr/LSW/flDownload.do?flSeq=157747045",
    "https://govbrief.kr/scan/003563/6%EC%9D%986/"
   ],
   "gates": [
    {
     "id": "j_size",
     "name": "중소기업 또는 중견기업",
     "kind": "smeOrMid",
     "field": "smeOk",
     "law": "발명진흥법 §11의2, 시행령 §6의6②3",
     "failMsg": "중소기업·중견기업만 신청할 수 있습니다."
    }
   ],
   "items": [
    {
     "id": "j_rule_assign",
     "name": "권리승계 절차 규정",
     "weight": 10,
     "kind": "bool",
     "field": "jobinvRuleAssign",
     "law": "직무발명보상 우수기업 인증기준 1가",
     "basis": "직무발명 권리의 승계 절차를 규정에 명시",
     "priority": 1,
     "howto": "취업규칙 또는 별도 직무발명규정에 승계 절차 조항을 넣습니다."
    },
    {
     "id": "j_rule_reward",
     "name": "보상형태·보상액 기준·지급방법 규정",
     "weight": 10,
     "kind": "bool",
     "field": "jobinvRuleReward",
     "law": "인증기준 1나",
     "basis": "보상 종류(금전·비금전), 산정 기준, 지급 시기·방법",
     "priority": 1,
     "howto": "출원보상·등록보상·실시보상으로 나눠 금액 기준을 표로 만듭니다."
    },
    {
     "id": "j_rule_committee",
     "name": "심의위원회·이의절차 규정",
     "weight": 10,
     "kind": "bool",
     "field": "jobinvRuleCommittee",
     "law": "인증기준 1다",
     "basis": "직무발명심의위원회 구성·운영, 이의신청·분쟁 조정·중재",
     "priority": 2,
     "howto": "위원 구성·회의 주기·이의 처리 기한을 규정에 적습니다."
    },
    {
     "id": "j_paid",
     "name": "2년 이내 보상 실적(금액)",
     "weight": 15,
     "kind": "gte",
     "field": "jobinvPaidAmount",
     "th": 1,
     "unit": "원",
     "law": "발명진흥법 시행령 §6의6②2",
     "basis": "신청일부터 과거 2년 이내 직무발명 보상 사실(비금전 포함)",
     "priority": 1,
     "howto": "보상금 지급 결의서·계좌 이체 내역을 준비합니다."
    },
    {
     "id": "j_rate",
     "name": "직무발명보상률(보상건수/대상건수)",
     "weight": 15,
     "kind": "jobinvRate",
     "law": "인증기준 2(보상내역 30점)",
     "basis": "보상률과 보상금액 비율이 각 15점",
     "partial": true,
     "priority": 2,
     "howto": "특허 출원·등록 대장과 보상 지급 대장을 대조해 보상률을 산출합니다."
    },
    {
     "id": "j_proc_consult",
     "name": "규정 도입·변경 시 협의·공표",
     "weight": 20,
     "kind": "bool",
     "field": "jobinvConsult",
     "law": "인증기준 3(절차 준수 40점)",
     "basis": "종업원 의견 청취, 규정 공표·게시",
     "priority": 1,
     "howto": "노사협의 회의록, 사내 게시 이력, 규정 배포 기록을 남깁니다."
    },
    {
     "id": "j_proc_notice",
     "name": "발명신고·보상 통지 절차 운영",
     "weight": 10,
     "kind": "bool",
     "field": "jobinvNotice",
     "law": "인증기준 3",
     "basis": "발명신고 접수·관리, 보상액 결정 통지",
     "priority": 2,
     "howto": "발명신고서 접수대장과 보상 통지서 사본을 보관합니다."
    },
    {
     "id": "j_proc_committee",
     "name": "심의위원회 운영·이의 처리 기록",
     "weight": 10,
     "kind": "bool",
     "field": "jobinvCommittee",
     "law": "인증기준 3",
     "basis": "위원회 회의록, 이의신청 처리 결과",
     "priority": 2,
     "howto": "연 1회 이상 위원회를 열고 회의록을 남깁니다."
    }
   ],
   "readyRule": [
    "j_paid",
    "j_rule_reward"
   ],
   "video": {
    "youtubeId": "",
    "title": "직무발명보상 우수기업, 규정만으로는 안 됩니다",
    "summary": [
     "규정 30점·보상내역 30점·절차 40점, 70점 이상이면 인증입니다.",
     "2년 이내 보상 실적이 없으면 신청 자체가 불가능합니다.",
     "등록료 70% 감면 등 인증 이후 실익과 준비 순서를 정리합니다."
    ]
   },
   "manual": {
    "md": "05-직무발명보상제도.md",
    "prefix": "05-"
   }
  }
 }
};
