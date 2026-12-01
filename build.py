#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
KbizLab 강민수 기업성장연구소 — 공식 홈페이지 빌드 스크립트
정적 HTML(index/education/books/privacy) · sitemap.xml · robots.txt · llms.txt 를 생성한다.
사용법: python3 build.py
"""
import json
import os
import html

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
SITE = "https://sunstop7-ux.github.io/kbizlab"
ASSET_VER = "20261201e"
TEL = "010-8353-6477"
TEL_HREF = "tel:01083536477"
MAIL = "sunstop7@gmail.com"
ADDRESS = "서울특별시 서초구 반포대로 59 선흥빌딩 6층"
MAPS = "https://www.google.com/maps/search/?api=1&query=%EC%84%9C%EC%9A%B8%ED%8A%B9%EB%B3%84%EC%8B%9C+%EC%84%9C%EC%B4%88%EA%B5%AC+%EB%B0%98%ED%8F%AC%EB%8C%80%EB%A1%9C+59"
BOOKS = "https://sunstop7-ux.github.io/kbizlab-books/"
CHECKLISTS = "https://sunstop7-ux.github.io/kbizlab-books/checklists.html"
LECTURE_KIT = "https://sunstop7-ux.github.io/kbizlab-lecture-kit/"
YOUTUBE = "https://www.youtube.com/@KbizLab기업성장연구소"
YOUTUBE_VIDEOS = "https://www.youtube.com/@KbizLab%EA%B8%B0%EC%97%85%EC%84%B1%EC%9E%A5%EC%97%B0%EA%B5%AC%EC%86%8C/videos"
NAVER = "https://blog.naver.com/sunstop7"
TISTORY = "https://kbizlab.tistory.com"
INSTAGRAM = "https://www.instagram.com/kbizlab/"
FACEBOOK = "https://www.facebook.com/kangminsoo1"
GITHUB = "https://github.com/sunstop7-ux"
YES24 = "https://www.yes24.com/product/author/534829"
ALADIN = "https://www.aladin.co.kr/author/wauthor_overview.aspx?AuthorSearch=%4010691410"

ICONS = {
    "phone": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6.6 3.5 9 3l1.7 4.1-2 1.4a12 12 0 0 0 5.8 5.8l1.4-2L20 14l-.5 2.4a2 2 0 0 1-2.2 1.6C10.9 17.4 6.6 13.1 5 6.1a2 2 0 0 1 1.6-2.2Z"/></svg>',
    "mail": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4.5 7 7.5 6 7.5-6"/></svg>',
    "pin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 21s7-6.1 7-11a7 7 0 1 0-14 0c0 4.9 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    "clock": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    "arrow": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    "up-right": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M9 7h8v8"/></svg>',
    "play": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5-11-6.5Z"/></svg>',
    "chevron": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>',
    "close": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    "youtube": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" aria-hidden="true"><rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10.5 9.5v5l4.5-2.5-4.5-2.5Z" fill="currentColor" stroke="none"/></svg>',
    "instagram": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1.1" fill="currentColor" stroke="none"/></svg>',
    "facebook": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.6 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.3-1.5 1.6-1.5h1.6V3.6c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1v2.3H8v3.1h2.3V21h3.3Z"/></svg>',
    "naver": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M5 4h4.7l5.1 7.7V4H19v16h-4.6l-5.2-7.9V20H5V4Z"/></svg>',
    "tistory": '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 5h16v3.4H14V20h-4V8.4H4V5Z"/></svg>',
    "check": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 13 4.5 4.5L19 7"/></svg>',
    "doc": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    "building": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 21V6.5L12 3l8 3.5V21"/><path d="M9 21v-5h6v5M8 9h1.5M14.5 9H16M8 12.5h1.5M14.5 12.5H16"/></svg>',
    "coin": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><ellipse cx="12" cy="6.5" rx="7" ry="3"/><path d="M5 6.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5M5 11.5v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/></svg>',
    "shield": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l7 3v5.5c0 4.4-2.9 7.7-7 9.5-4.1-1.8-7-5.1-7-9.5V6l7-3Z"/><path d="m9 12 2 2 4-4"/></svg>',
    "chart": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19V5M4 19h16"/><path d="M8 15v-4M12.5 15V8M17 15v-6"/></svg>',
    "handshake": '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="8" r="3"/><path d="M2.8 20c0-3.1 2.3-5.4 5.2-5.4 1.4 0 2.6.5 3.5 1.4"/><path d="M13.5 12.5h7m-3-3 3 3-3 3"/></svg>',
}

# ---------------------------------------------------------------------------
# 컨설팅 세부 항목 19개
# ---------------------------------------------------------------------------
GROUPS = [
    ("g1", "경영 안정화", "회사의 기본 규칙과 자본구조를 정리하는 5가지",
     "정관·배당, 신용등급, 법인전환, 산업재산권, 사내근로복지기금까지 — 대표가 직접 결정해야 하는 기준을 문서와 숫자로 남깁니다."),
    ("g2", "혁신기업 인증", "기술과 경영을 증명해 지원의 문턱을 낮추는 5가지",
     "기업부설연구소·벤처·이노비즈·메인비즈·조달 — 인증은 서류가 아니라 운영 기록에서 나옵니다."),
    ("g3", "전문기업 인증", "업의 전문성을 공인받아 판로와 인력을 확보하는 5가지",
     "병역특례, 사회적기업, 부품소재·뿌리기술, ISO — 업종별 지정 요건을 갖추고 유지하는 방법까지."),
    ("g4", "비용 절감", "지출 구조를 다시 설계하는 4가지",
     "R&D, 고용지원금, 4대보험료, 전기요금 — 받을 수 있는 돈과 줄일 수 있는 고정비를 함께 봅니다."),
]

ITEMS = [
    dict(
        id="jangwan", group="g1", no=1, title="정관·배당정책",
        tag="배당가능이익과 정관 조항을 함께 점검합니다",
        kicker="경영 안정화 · 01",
        summary="배당은 이익이 있을 때만, 정관이 허용할 때만 가능합니다. 배당 계획과 승계 일정을 같은 시간표에 놓고 정관을 정비합니다.",
        q=[
            ("배당은 얼마나, 언제 할 수 있나요?",
             "재무제표상 배당가능이익이 있을 때만 배당할 수 있습니다(상법 제462조). 정기배당은 정기주주총회에서 결정하고, 연 중간에 배당하려면 정관에 중간배당 근거가 있어야 합니다."),
            ("정관은 언제 손봐야 하나요?",
             "지분 변동, 승계, 배당 계획이 바뀌는 시점입니다. 임원 보수·퇴직금 지급 기준을 정관이나 별도 규정에 두면 세무상 부인될 위험을 줄일 수 있습니다."),
            ("주주마다 배당을 다르게 줄 수 있나요?",
             "차등배당은 세무상 증여로 볼 수 있어 사전 검토가 필요합니다. 종류주식(배당우선주·무의결권주) 활용도 함께 비교합니다."),
        ],
        points=[
            ("배당가능이익 계산", "이익준비금 10% 이상 적립(자본금의 1/2에 이를 때까지)을 반영한 실제 배당 여력을 먼저 계산합니다."),
            ("정관 조항 점검", "배당 시기·종류, 중간배당, 종류주식, 임원 보수·퇴직금, 주식 양도 제한 조항을 한 번에 확인합니다."),
            ("주주별 세부담", "배당소득세와 금융소득 종합과세 해당 여부를 주주별로 시뮬레이션합니다."),
            ("승계와의 정합성", "배당으로 승계 재원을 만들 계획이라면 지분 이전 순서·시기와 함께 설계합니다."),
        ],
        care=[
            "정관 변경은 주주총회 특별결의와 변경등기가 필요합니다.",
            "배당가능이익이 없는데 배당하면 위법배당이 됩니다.",
            "세율과 한도는 개정될 수 있어 실행 시점 기준으로 확인합니다.",
        ],
        book="대한민국 CEO를 위한 법인경영의 정석", checklist="자본구조·가지급금 점검표",
    ),
    dict(
        id="credit", group="g1", no=2, title="신용등급관리",
        tag="재무제표가 등급에 어떻게 반영되는지 점검합니다",
        kicker="경영 안정화 · 02",
        summary="신용등급은 대출 한도·금리·입찰 적격심사에 동시에 영향을 줍니다. 결산 전에 정리할 수 있는 항목과 아닌 항목을 구분합니다.",
        q=[
            ("은행 한도가 왜 늘지 않나요?",
             "부채비율·차입금 의존도·이자보상배율 같은 안정성 지표와, 가지급금·가수금·미수금 같은 계정과목이 함께 반영됩니다. 결산 전에 실제 거래 기준으로 정리할 수 있는 항목을 먼저 봅니다."),
            ("등급을 올리려면 무엇부터 손대야 하나요?",
             "대표자 신용과 세금 체납 여부, 연체 이력이 기본입니다. 그 위에서 차입 구조와 운전자본(매출채권·재고 회전)을 정리하는 순서가 효과적입니다."),
        ],
        points=[
            ("재무 항목", "안정성(부채비율·차입금 의존도), 수익성(영업이익률·이자보상배율), 성장성, 활동성을 평가사 기준으로 나눠 봅니다."),
            ("계정과목 정리", "가지급금·가수금, 장기 미수금, 과다 재고처럼 등급에 불리하게 작용하는 항목을 찾습니다."),
            ("비재무 항목", "업력, 대표자 신용, 체납·연체, 기술력, 거래처 안정성을 함께 점검합니다."),
            ("입찰과의 연결", "공공 입찰 적격심사에 신용평가 등급이 점수로 반영되므로 조달 준비와 같이 봅니다."),
        ],
        care=[
            "실제 거래를 반영한 정리만 가능하며, 재무제표를 꾸미는 방식은 다루지 않습니다.",
            "등급은 평가사별 모형에 따라 달라질 수 있습니다.",
        ],
        book="재무와 세무의 밸런스 컨설팅", checklist="자본구조·가지급금 점검표",
    ),
    dict(
        id="incorporate", group="g1", no=3, title="개인사업자 법인전환",
        tag="전환 시기와 방식을 숫자로 비교합니다",
        kicker="경영 안정화 · 03",
        summary="법인이 항상 유리한 것은 아닙니다. 소득 구간, 자산 구성, 인허가·인력 승계까지 계산해 전환 시점과 방식을 정합니다.",
        q=[
            ("매출이 얼마를 넘으면 법인이 유리한가요?",
             "매출보다 소득금액이 기준입니다. 소득세 최고세율(지방세 포함 49.5%)과 법인세율 구간을 비교하고, 법인에서 다시 인출할 때의 세금(급여·배당·퇴직금)까지 함께 계산해야 실제 차이가 보입니다."),
            ("직원·계약·인허가는 어떻게 넘어가나요?",
             "사업양수도 방식이면 근로관계와 계약을 포괄 승계할 수 있습니다. 인허가·4대보험·거래처 계약의 개별 승계 여부를 미리 확인합니다."),
        ],
        points=[
            ("전환 방식 비교", "현물출자(조세특례제한법 제32조 이월과세), 사업양수도, 신규 설립 후 청산 중 자산 규모에 맞는 방식을 고릅니다."),
            ("이월과세 요건", "사업용 고정자산을 포함한 사업 전체 이전, 출자가액이 순자산가액 이상, 설립일로부터 3개월 내 이전등기가 핵심입니다."),
            ("사후 요건", "전환 후 통상 5년 안에 사업을 폐지하거나 대표자 지분이 크게 줄면 감면·이월과세가 추징될 수 있습니다."),
            ("인출 구조 설계", "법인 자금을 대표가 쓰는 방식을 급여·배당·퇴직금으로 미리 설계해 가지급금을 만들지 않습니다."),
        ],
        care=[
            "부동산·재고가 많은 사업은 취득세·등기 비용과 감정평가 필요 여부를 먼저 확인합니다.",
            "인허가 업종은 승계 가능 여부가 전환 방식 자체를 바꿀 수 있습니다.",
        ],
        book="창업과 투자", checklist="법인 설립 체크리스트",
    ),
    dict(
        id="ip", group="g1", no=4, title="산업재산권 활용",
        tag="특허·상표를 자금과 인증으로 연결합니다",
        kicker="경영 안정화 · 04",
        summary="보유한 특허·상표가 회사 명의인지, 직무발명 승계가 되어 있는지부터 확인하고 자금·세제·인증 활용을 설계합니다.",
        q=[
            ("특허가 있는데 실제로 돈이 되나요?",
             "기술평가를 거쳐 보증·대출(IP 담보), 기술이전·라이선스 수익, 벤처·R&D 평가 가점으로 연결됩니다. 권리 범위와 존속 상태가 먼저 정리되어야 합니다."),
            ("대표 개인 명의 특허를 회사로 옮기면 세금은?",
             "양도·출자로 보는지에 따라 과세가 달라집니다. 회사가 권리를 갖고 있어야 비용·보증·인증에 활용할 수 있으므로 변리사와 함께 이전 방식을 정합니다."),
        ],
        points=[
            ("권리 현황", "등록·출원 권리 목록, 권리자(법인/개인), 존속기간, 연차료 납부 상태를 표로 정리합니다."),
            ("직무발명", "직무발명보상규정을 갖추고 보상하면 보상금을 비용으로 처리하고 근로자는 일정 한도까지 비과세 혜택을 받을 수 있습니다."),
            ("활용 목적", "자금 조달, 세제, 인증 가점, 라이선스 수익 중 목적을 먼저 정하고 수단을 고릅니다."),
            ("전문가 협업", "권리 범위 판단과 출원은 변리사 업무입니다. 연구소는 경영·재무 활용 설계를 맡습니다."),
        ],
        care=[
            "연구개발 성과가 개인 명의로 남아 있으면 회사 인증·세액공제에서 불리할 수 있습니다.",
            "라이선스 계약은 사용료 산정 근거와 원천징수 의무를 함께 확인합니다.",
        ],
        book="AI를 활용한 기업인증 실무가이드", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="welfare", group="g1", no=5, title="사내근로복지기금",
        tag="복지와 절세를 한 제도로 설계합니다",
        kicker="경영 안정화 · 05",
        summary="사업주 출연금은 손금으로 인정됩니다. 다만 2026년 개정 상법과 근로복지 제도 변화로 활용 방식이 달라져 설계를 다시 봐야 합니다.",
        q=[
            ("기금을 만들면 세금이 얼마나 줄어드나요?",
             "출연금은 요건과 한도 안에서 손금(비용)으로 처리됩니다. 한도와 손금 인정 범위는 세법 개정에 따라 달라지므로 출연 규모는 상담 시점 기준으로 계산합니다."),
            ("자사주를 기금에 출연할 수 있나요?",
             "2026년 개정 상법에 따라 자기주식은 일정 기간 안에 소각해야 하므로, 자기주식을 기금에 출연하는 방식은 더 이상 활용하기 어렵습니다. 대신 현금 출연과 복지 설계로 방향을 잡습니다."),
            ("기금으로 사택을 마련할 수 있나요?",
             "2026년 10월부터 기금으로 사택(기숙사)을 마련하는 방식이 허용됩니다. 직원 주거 지원을 기금 사업으로 설계할 수 있는지 요건을 확인합니다."),
        ],
        points=[
            ("설립 요건", "법인세·소득세를 내는 사업주, 근로자 대표와의 노사 합의, 정관과 노사 동수의 기금협의회 구성이 필요합니다."),
            ("운영 설계", "주택·전세자금 대여, 장학금, 의료비, 경조사비, 복지몰 포인트 등 사업을 정관에 맞춰 구성합니다."),
            ("변경된 규정 반영", "자기주식 출연 불가, 기금사택 허용 등 2026년 제도 변화를 전제로 출연·운영 계획을 다시 세웁니다."),
            ("유지 의무", "기금은 회사와 별개 법인이므로 사업주가 임의로 쓸 수 없고, 사업 보고와 결산 의무가 있습니다."),
        ],
        care=[
            "설립 인가는 관할 고용노동지청 절차를 따르며, 출연 후에는 목적 외 사용이 제한됩니다.",
            "손금 한도와 복지 급여의 근로소득 과세 여부는 개정 세법을 확인해야 합니다.",
        ],
        book="사장님들이 몰래 사보는 법인컨설턴트 비밀노트", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="lab", group="g2", no=6, title="기업부설연구소",
        tag="설립부터 사후 실사까지 관리합니다",
        kicker="혁신기업 인증 · 06",
        summary="연구소는 인정받고 끝나지 않습니다. 요건 유지와 연구노트·비용 구분경리가 세액공제의 지속 조건입니다.",
        q=[
            ("연구원 두 명이면 설립할 수 있나요?",
             "일반 중소기업은 통상 연구전담요원 2명 이상이 기준입니다. 기업 규모와 창업 시기에 따라 인원 기준이 다르고, 다른 부서와 구분되는 독립된 연구 공간과 시설이 필요합니다."),
            ("설립 후 점검에서 무엇을 보나요?",
             "연구전담요원의 전담 여부, 연구 공간 유지, 연구노트 작성, 연구개발비 구분경리를 확인합니다. 요건이 흐트러지면 인정 취소나 세액공제 추징으로 이어질 수 있습니다."),
        ],
        points=[
            ("인원·공간 요건", "연구전담요원 자격과 전담 여부, 연구 공간 구획과 시설·장비를 사전 점검합니다."),
            ("신고 실무", "한국산업기술진흥협회(KOITA) 온라인 신고, 재직 증명·도면·사진 등 증빙을 준비합니다."),
            ("세제 효과", "연구·인력개발비 세액공제와 지방세 감면, 정부 R&D·인증 평가 가점으로 이어집니다."),
            ("사후 관리", "연구노트, 변경 신고, 연구개발비 집행 체계를 정기적으로 점검합니다."),
        ],
        care=[
            "설립 후 요건 미달이 확인되면 인정 취소와 세액공제 추징이 발생할 수 있습니다.",
            "연구 활동과 무관한 인력·공간은 인정되지 않습니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="venture", group="g2", no=7, title="벤처기업 확인",
        tag="어떤 유형으로 확인받을 수 있는지 진단합니다",
        kicker="혁신기업 인증 · 07",
        summary="벤처투자·연구개발·혁신성장·예비벤처는 요건이 전혀 다릅니다. 회사 이력에서 가장 유리한 유형을 먼저 찾습니다.",
        q=[
            ("우리는 어떤 유형으로 받을 수 있나요?",
             "투자 유치 이력이 있으면 벤처투자기업, 연구개발비 비중이 높으면 연구개발기업, 기술성 평가가 강하면 혁신성장유형이 유력합니다. 세 요건을 동시에 계산해 유리한 유형을 고릅니다."),
            ("확인서 유효기간과 갱신은?",
             "확인일로부터 2년이며, 만료 전 재확인을 신청해야 합니다. 기간이 끝나면 세제 혜택과 가점이 함께 끊깁니다."),
        ],
        points=[
            ("유형별 요건", "투자금액·투자 비율, 연구개발비 절대액과 매출 대비 비율, 기술성·사업성 평가 등급을 각각 확인합니다."),
            ("평가 준비", "벤처확인종합관리시스템 신청서와 사업계획서, 증빙 서류를 평가기관 기준에 맞춰 정리합니다."),
            ("혜택 연결", "창업 초기 법인세·소득세 감면, 취득세·재산세 감면, 정책자금·보증 우대, 스톡옵션 비과세 특례를 함께 봅니다."),
            ("만료 관리", "2년 주기의 갱신 일정을 캘린더에 두고 변경 사항을 신고합니다."),
        ],
        care=[
            "금액·비율 기준은 정기적으로 바뀌므로 신청 전 현행 기준을 확인합니다.",
            "세제 혜택은 업종·창업 시기·지역에 따라 적용이 달라집니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="innobiz", group="g2", no=8, title="이노비즈 인증",
        tag="기술혁신 역량을 평가 항목별로 준비합니다",
        kicker="혁신기업 인증 · 08",
        summary="기술혁신 시스템·역량·사업화·성과를 종합 평가합니다. 준비 기간이 몇 달 걸리므로 일정을 앞당겨 점검합니다.",
        q=[
            ("업력 3년인데 준비가 될까요?",
             "업력 3년 이상이 기본 요건입니다. 연구소·지식재산·R&D 실적·기술개발 문서 체계를 항목별로 채점해 부족한 부분을 먼저 보완합니다."),
            ("떨어지면 언제 다시 신청할 수 있나요?",
             "평가 결과와 보완 사항에 따라 재신청 시점이 달라집니다. 탈락 사유를 항목별로 확인해 다음 평가에 반영하는 것이 중요합니다."),
        ],
        points=[
            ("평가 구조", "기술혁신 시스템, 기술개발 역량, 기술 사업화 능력, 기술혁신 성과의 4개 부문 점수를 확인합니다."),
            ("사전 진단", "업력·재무·기술개발 실적을 먼저 진단해 예상 점수와 부족 항목을 파악합니다."),
            ("서면·현장 평가", "서류만이 아니라 현장 평가가 있으므로 실제 운영 기록과 담당자 준비가 필요합니다."),
            ("유지·갱신", "유효기간 3년, 만료 전 갱신 평가를 일정에 넣습니다."),
        ],
        care=[
            "평가 점수 체계와 합격 기준은 개정 공고에 따라 달라집니다.",
            "준비가 늦으면 자금·입찰 일정을 놓칠 수 있어 최소 3~6개월 전 점검이 안전합니다.",
        ],
        book="AI를 활용한 기업인증 실무가이드", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="mainbiz", group="g2", no=9, title="메인비즈 인증",
        tag="경영혁신 활동을 기록으로 증명합니다",
        kicker="혁신기업 인증 · 09",
        summary="경영 전략·인사·마케팅·생산품질·재무의 혁신 활동을 평가합니다. 문서만 만드는 준비는 현장 평가에서 드러납니다.",
        q=[
            ("경영혁신을 서류로만 만들면 되나요?",
             "평가는 실제 운영 기록을 봅니다. 규정·매뉴얼이 있어도 적용 기록과 성과 자료가 없으면 점수를 받기 어렵습니다."),
            ("이노비즈와 함께 준비할 수 있나요?",
             "기술·경영 양쪽 자료를 공유할 수 있어 함께 준비하면 효율적입니다. 다만 평가 기준과 주관 기관이 달라 각각의 요건을 확인해야 합니다."),
        ],
        points=[
            ("평가 부문", "경영 전략, 인사·조직, 마케팅, 생산·품질, 재무 관리의 혁신 활동을 봅니다."),
            ("증빙 정리", "규정, 매뉴얼, 교육 기록, 성과 자료를 부문별로 묶어 평가 항목에 대응시킵니다."),
            ("현장 평가", "인터뷰와 현장 확인에 대비해 담당자별 설명 포인트를 정리합니다."),
            ("유지", "유효기간 3년, 만료 전 갱신과 변경 신고를 관리합니다."),
        ],
        care=[
            "기준 점수와 혜택은 해마다 공고가 달라질 수 있습니다.",
            "업력 3년 이상 등 기본 요건을 먼저 확인합니다.",
        ],
        book="AI를 활용한 기업인증 실무가이드", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="g2b", group="g2", no=10, title="나라장터·조달",
        tag="공공 판로 진입을 등록부터 준비합니다",
        kicker="혁신기업 인증 · 10",
        summary="입찰참가자격 등록, 직접생산확인, 품목별 인증을 갖추면 공공기관이라는 안정적인 거래처가 열립니다.",
        q=[
            ("공공입찰이 처음인데 무엇부터 해야 하나요?",
             "공동인증서 발급과 나라장터 회원 가입, 입찰참가자격 등록(업종·품목) 순서입니다. 국세·지방세 체납이 없어야 합니다."),
            ("직접생산확인은 언제 필요한가요?",
             "중소기업자간 경쟁제품 등 제조 품목을 납품할 때 필요하며 유효기간은 2년입니다. 품목별로 KC 인증 등 별도 요건이 붙을 수 있습니다."),
        ],
        points=[
            ("등록 준비", "업종·품목 선택과 입찰참가자격 등록, 공동인증서와 기본 서류를 정리합니다."),
            ("우대 확인서", "벤처·이노비즈·여성기업 등 확인서가 심사 가점과 수의계약 자격에 연결됩니다."),
            ("품목 분석", "중소기업자간 경쟁제품, 수의계약 가능 품목, 발주기관별 공고 주기를 파악합니다."),
            ("적격심사", "신용평가 등급과 실적이 점수로 반영되므로 신용등급 관리와 함께 준비합니다."),
        ],
        care=[
            "입찰 기준은 발주기관과 공고마다 다릅니다.",
            "서류 허위 기재나 담합은 참가 제한 사유가 됩니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="military", group="g3", no=11, title="병역특례기업 지정",
        tag="전문연구요원·산업기능요원 지정을 준비합니다",
        kicker="전문기업 인증 · 11",
        summary="연구 인력과 기술 인력을 안정적으로 확보하는 제도입니다. 지정 이후 복무 관리까지가 실제 과제입니다.",
        q=[
            ("연구소가 있으면 전문연구요원을 받을 수 있나요?",
             "기업부설연구소를 보유한 지정 업종 기업이 기본 대상입니다. 업종, 연구 인력, 재무 요건과 함께 병무청 공고의 정원을 확인해야 합니다."),
            ("지정되면 인원은 어떻게 정해지나요?",
             "서류 심사와 현지 확인, 선정 심의를 거쳐 배정 인원이 정해집니다. 정원은 해마다 달라질 수 있습니다."),
        ],
        points=[
            ("대상 판단", "업종(제조업·소프트웨어 등), 규모, 연구소·기술 인력 보유 여부로 지정 가능성을 진단합니다."),
            ("결격 사유", "세금 체납, 임금 체불, 4대보험 미가입 여부를 먼저 정리합니다."),
            ("신청 실무", "병역일터 신청 서류(사업자·연구소·재무 서류, 인력 현황)를 준비하고 현지 조사에 대응합니다."),
            ("복무 관리", "보수 지급, 근무지 변경, 업무 범위 신고를 지켜야 지정이 유지됩니다."),
        ],
        care=[
            "복무 위반은 지정 취소·인원 감축으로 이어질 수 있습니다.",
            "전문연구요원과 산업기능요원은 소관 법령과 요건이 다릅니다.",
        ],
        book="2026 노무 핵심가이드", checklist="노무 리스크 점검표",
    ),
    dict(
        id="social", group="g3", no=12, title="사회적 기업",
        tag="사회적 목적과 수익 구조를 함께 갖춥니다",
        kicker="전문기업 인증 · 12",
        summary="조직 형태, 사회적 목적, 이해관계자 참여, 영업수입 비율을 모두 충족해야 합니다. 인증 후 유지 의무도 큽니다.",
        q=[
            ("일반 회사도 사회적 기업 인증을 받을 수 있나요?",
             "상법상 회사도 가능합니다. 다만 정관에 사회적 목적을 담고, 이윤의 3분의 2 이상을 사회적 목적에 재투자하는 등의 요건을 갖춰야 합니다."),
            ("인증 뒤에 관리할 것은 무엇인가요?",
             "사업 보고와 요건 유지 점검을 받습니다. 요건을 지키지 못하면 인증이 취소되고 지원금이 환수될 수 있습니다."),
        ],
        points=[
            ("조직·목적", "법이 정한 조직 형태, 취약계층 일자리·사회서비스 제공 등 사회적 목적 유형을 정합니다."),
            ("의사결정 구조", "근로자·이용자 등 이해관계자가 참여하는 구조를 정관과 규정에 반영합니다."),
            ("재무 요건", "영업활동 수입이 노무비 대비 일정 비율 이상이어야 하며, 이윤 재투자 조건을 확인합니다."),
            ("지원 연결", "인건비·사회보험료·사업개발비 지원과 공공기관 우선구매 대상 여부를 함께 봅니다."),
        ],
        care=[
            "지자체 예비사회적기업 지정을 거치는 경로가 준비에 유리한 경우가 많습니다.",
            "인증 후 요건 미충족은 지원금 환수로 이어질 수 있습니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="parts", group="g3", no=13, title="부품소재 전문기업",
        tag="소재·부품 품목 해당 여부부터 확인합니다",
        kicker="전문기업 인증 · 13",
        summary="정부가 정한 소재·부품 분류에 해당하고 매출 비중 요건을 충족해야 합니다. 품목 코드 확인이 첫 단계입니다.",
        q=[
            ("우리 제품이 소재·부품 품목에 해당하는지 어떻게 알 수 있나요?",
             "소재·부품 분류 코드와 생산 품목을 대조해 확인합니다. 코드가 맞지 않으면 매출 비중이 높아도 신청이 어렵습니다."),
            ("매출 비중은 얼마 이상이어야 하나요?",
             "전체 매출 중 해당 소재·부품 매출이 일정 비율 이상이어야 하며, 기준은 공고로 확인합니다."),
        ],
        points=[
            ("품목 확인", "생산 품목과 소재·부품 분류 코드를 대조하고 매출 비중을 계산합니다."),
            ("서류 준비", "사업자등록증, 재무제표, 매출 자료, 생산 시설·공정 자료를 정리합니다."),
            ("현장 확인", "서류 검토와 현장 확인을 거쳐 확인서가 발급됩니다."),
            ("유지", "유효기간 중 변경 신고와 갱신을 관리하고 지원사업 신청에 활용합니다."),
        ],
        care=[
            "확인 기관과 품목 범위, 혜택은 개정될 수 있어 최신 공고를 확인합니다.",
            "매출 비중 계산 기준(직접 생산분 여부)을 먼저 확정해야 합니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="roottech", group="g3", no=14, title="뿌리기술 전문기업",
        tag="주조·금형·용접 등 기반 기술 기업의 지정",
        kicker="전문기업 인증 · 14",
        summary="뿌리기술 매출 비중과 설비·인력을 갖춰 산업통상자원부 지정을 받습니다. 자동화·설비 지원의 발판이 됩니다.",
        q=[
            ("주조·금형 업체인데 지정 대상인가요?",
             "뿌리산업 진흥법이 정한 뿌리기술(주조·금형·소성가공·용접·표면처리·열처리 등)을 활용하고 매출 비중 요건을 충족하면 대상이 됩니다. 법령 개정으로 범위가 넓어질 수 있습니다."),
            ("지정되면 어떤 지원을 받나요?",
             "자동화·스마트공장, 설비 개선, 인력 지원사업 신청 자격과 정책자금·보증 우대, R&D 가점으로 이어집니다."),
        ],
        points=[
            ("기술 분류", "공정이 뿌리기술 분류에 해당하는지, 매출 비중이 기준을 넘는지 확인합니다."),
            ("설비·인력", "해당 공정의 설비와 기술 인력 보유 현황을 정리합니다."),
            ("신청·심사", "뿌리산업 진흥센터 등 지정 기관에 신청하고 서류 심사·현장 확인을 거칩니다."),
            ("사후 관리", "지정 후 변경 사항 신고와 갱신을 관리합니다."),
        ],
        care=[
            "지정 기준과 지원 내용은 해마다 달라질 수 있습니다.",
            "매출 증빙이 공정별로 구분되지 않으면 비중 산정이 어려울 수 있습니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="iso", group="g3", no=15, title="ISO 인증",
        tag="필요한 규격을 고르고 심사까지 준비합니다",
        kicker="전문기업 인증 · 15",
        summary="품질·환경·안전보건·정보보호 등 규격은 요구하는 문서와 운영 기록이 다릅니다. 거래처가 요구하는 규격부터 확인합니다.",
        q=[
            ("ISO 9001만 있으면 충분한가요?",
             "거래처·발주처가 요구하는 규격이 다릅니다. 제조는 9001, 환경 규제 대응은 14001, 중대재해 대응은 45001, 정보보호는 27001을 검토합니다."),
            ("문서만 만들면 인증이 되나요?",
             "문서대로 실제 운영한 기록(내부심사, 경영검토, 교육)이 있어야 합니다. 운영 없이 만든 문서는 사후심사에서 지적됩니다."),
        ],
        points=[
            ("규격 선택", "업종과 고객 요구에 맞는 규격을 고르고 인증 범위를 정합니다."),
            ("문서 체계", "방침·매뉴얼·절차서·기록 양식을 현장 업무에 맞게 만듭니다."),
            ("심사 대응", "1단계 문서심사, 2단계 현장심사를 준비하고 부적합 사항을 시정합니다."),
            ("유지", "매년 사후심사, 3년마다 갱신심사를 일정에 넣습니다."),
        ],
        care=[
            "심사 수수료는 인증기관과 직원 수에 따라 다릅니다.",
            "인증 범위에 포함되지 않은 공정은 심사 대상이 아니므로 범위 설정이 중요합니다.",
        ],
        book="AI를 활용한 기업인증 실무가이드", checklist="노무 리스크 점검표",
    ),
    dict(
        id="rnd", group="g4", no=16, title="R&D 컨설팅",
        tag="참여 가능한 과제를 찾고 사업계획서를 세웁니다",
        kicker="비용 절감 · 16",
        summary="기술성과 사업화 가능성, 수행 역량을 평가합니다. 공고 주기와 비목별 집행 기준을 함께 관리해야 합니다.",
        q=[
            ("우리 기술로 정부 R&D 과제가 될까요?",
             "기술성·사업화 계획·수행 인력·연구 시설을 종합 평가합니다. 연구소 보유 여부가 유리하게 작용하며, 과제 적합성을 먼저 진단합니다."),
            ("사업계획서에서 무엇을 가장 보나요?",
             "개발 필요성, 기술성, 사업화 계획, 수행 역량, 예산의 정합성을 봅니다. 특히 예산과 수행 계획이 어긋나면 감점됩니다."),
        ],
        points=[
            ("과제 탐색", "중기부·산업부·과기부 사업 중 기업 규모·업력·분야에 맞는 공고를 찾습니다."),
            ("계획서 구성", "필요성, 기술성, 사업화, 수행 역량, 예산을 평가 기준에 맞춰 작성합니다."),
            ("집행 관리", "인건비·재료비·장비 등 비목별 집행과 증빙을 관리합니다."),
            ("사후 성과", "최종 평가와 정산, 성과 보고까지 일정으로 관리합니다."),
        ],
        care=[
            "연구비 부정 사용은 환수와 참여 제한으로 이어집니다.",
            "선정 여부는 평가로 결정되므로 결과를 보장할 수 없습니다.",
        ],
        book="정책자금·인증·R&D 완전정복", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="employ", group="g4", no=17, title="고용지원금 컨설팅",
        tag="채용 전에 확인해야 받을 수 있습니다",
        kicker="비용 절감 · 17",
        summary="지원금은 요건보다 신청 시점에서 갈립니다. 채용 계획을 세울 때 함께 설계해야 합니다.",
        q=[
            ("채용 후에 신청해도 되나요?",
             "사업에 따라 채용 전에 참여 신청을 해야 하는 경우가 있습니다. 사후 신청으로는 대상이 되지 않는 지원금이 있어 계획 단계에서 확인해야 합니다."),
            ("여러 지원금을 같이 받을 수 있나요?",
             "같은 근로자·같은 목적의 중복 수급은 제한됩니다. 조합 가능한 조합을 미리 계산합니다."),
        ],
        points=[
            ("지원금 유형", "청년 채용 장려금, 고용촉진·고용유지 지원, 일·생활 균형 지원, 통합고용세액공제를 구분합니다."),
            ("공통 요건", "고용보험 가입 사업장, 정해진 기간 고용 유지, 체납·감원 이력 없음, 중복 제한을 확인합니다."),
            ("신청 절차", "사업 참여 신청 → 채용·유지 → 임금 기록 → 고용24 신청 순서를 지킵니다."),
            ("환수 예방", "요건에 맞춘 채용 계획과 기록 관리로 환수 위험을 줄입니다."),
        ],
        care=[
            "지원 금액과 요건은 해마다 개편되고 예산 소진 시 조기 마감됩니다.",
            "허위 신청은 환수와 제재 대상입니다.",
        ],
        book="2026 노무 핵심가이드", checklist="지원제도·연구소·고용지원금 점검표",
    ),
    dict(
        id="insurance", group="g4", no=18, title="4대보험료 절감",
        tag="급여 구조와 부과 방식을 합법적으로 점검합니다",
        kicker="비용 절감 · 18",
        summary="비과세 항목과 지원 제도를 활용하면 사업주 부담을 줄일 수 있습니다. 허위 신고는 다루지 않습니다.",
        q=[
            ("식대·차량보조는 얼마까지 비과세인가요?",
             "식대, 자가운전보조금, 6세 이하 자녀 보육수당 등은 한도 안에서 소득세가 비과세이고 보험료 산정 보수에서도 제외됩니다. 한도는 세법 개정을 확인해야 합니다."),
            ("두루누리 지원은 어떤 사업장이 받나요?",
             "10인 미만 소규모 사업장의 저임금 근로자에 대해 고용·국민연금 보험료 일부를 지원합니다. 요건과 지원 수준은 해마다 바뀝니다."),
        ],
        points=[
            ("보수 구성", "기본급·수당·비과세 항목을 분리해 부과 기준을 정확히 만듭니다."),
            ("산재 요율", "실제 업무에 맞는 사업종류인지, 개별실적요율 적용 대상인지 확인합니다."),
            ("신고 정확성", "취득·상실 신고 시기, 보수총액 신고, 정산 보험료 과다·과소 납부를 점검합니다."),
            ("환급 확인", "과다 납부가 확인되면 환급 신청으로 돌려받습니다."),
        ],
        care=[
            "실제 지급하지 않는 급여를 줄이거나 보수를 허위 신고하는 방식은 안내하지 않습니다.",
            "낮은 보수 신고는 장래 연금·실업급여 수령액에 영향을 줍니다.",
        ],
        book="2026 노무 핵심가이드", checklist="노무 리스크 점검표",
    ),
    dict(
        id="electric", group="g4", no=19, title="전기요금 절감",
        tag="계약 조건과 사용 패턴을 다시 계산합니다",
        kicker="비용 절감 · 19",
        summary="계약종별·계약전력·역률·가동 시간대를 점검하면 고정비가 줄어듭니다. 절감액은 사용 패턴에 따라 다릅니다.",
        q=[
            ("계약전력이 실제 사용량보다 큰가요?",
             "최대수요전력 기록과 계약전력을 비교하면 과다 계약 여부를 알 수 있습니다. 계약전력을 낮추면 기본요금이 줄지만 초과 사용 부가금 위험을 함께 봐야 합니다."),
            ("시간대별 요금제가 유리할까요?",
             "경부하 시간대로 가동을 옮길 수 있는 업종이면 유리합니다. 생산 일정과 함께 시뮬레이션합니다."),
        ],
        points=[
            ("계약 구조", "계약종별(산업용·일반용), 계약전력, 선택요금제를 실제 용도와 비교합니다."),
            ("사용 패턴", "최근 1년 고지서로 월별 최대수요전력·사용량·역률을 분석합니다."),
            ("설비 개선", "고효율 인버터, LED, 피크 관리, 태양광 자가소비와 지원사업을 검토합니다."),
            ("변경 실행", "한국전력 계약 변경 신청과 공사를 진행하고 변경 후 요금을 확인합니다."),
        ],
        care=[
            "절감액은 사용 패턴에 따라 달라 일정 금액을 약속할 수 없습니다.",
            "계약 변경 후 일정 기간 재변경이 제한될 수 있습니다.",
        ],
        book="재무와 세무의 밸런스 컨설팅", checklist="자본구조·가지급금 점검표",
    ),
]

SERVICES = [
    ("법인 설립 · 지배구조", "building",
     "법인을 세우거나 동업을 시작할 때 지분을 어떻게 나눌까요?",
     ["법인 설립", "주주 구성", "경영권 설계"], "jangwan", "지배구조 설계 상세 보기"),
    ("법인 재무 · 자본구조", "coin",
     "미처분이익잉여금과 가지급금, 어디서부터 점검할까요?",
     ["재무제표 진단", "가지급금", "신용등급"], "credit", "자본구조 점검 상세 보기"),
    ("정책자금 · 투자유치", "chart",
     "사업을 확장하려는데 우리 회사에 맞는 자금 조달은 무엇일까요?",
     ["정책자금", "투자유치", "조달 계획"], "rnd", "자금조달 상세 보기"),
    ("기업인증 · 연구소 · R&D", "shield",
     "우리 회사는 어떤 인증부터 준비해야 할까요?",
     ["벤처·이노비즈", "기업부설연구소", "ISO"], "lab", "인증 로드맵 상세 보기"),
    ("가업승계 · 상속 · 증여", "handshake",
     "자녀에게 회사를 넘기려면 언제부터 준비해야 할까요?",
     ["승계 시나리오", "증여세 과세특례", "가업상속공제"], "journey", "승계 준비 상세 보기"),
    ("CEO · 법인컨설턴트 교육", "doc",
     "경영자와 실무자가 현장 사례를 배우고 싶습니다.",
     ["CEO 특강", "양성 과정", "기업 맞춤 강의"], "welfare", "교육 안내 보기"),
]
# 서비스 카드의 마지막 링크는 education.html 로 연결 (welfare 항목은 임시 키)

PROCESS = [
    ("첫 상담 · 기업 진단", "대표님의 고민을 듣고, 상담 주제에 따라 재무제표·주주명부 등 필요한 자료를 함께 살펴봅니다.",
     "우리 회사에서 먼저 해결할 과제"),
    ("대안 검토 · 계획 수립", "가능한 방안을 비교하고, 회사의 자금 사정과 경영 일정에 맞춰 실행 순서를 정합니다.",
     "선택할 수 있는 방안과 추진 일정"),
    ("실행 지원 · 전문가 협업", "준비할 자료와 담당자를 정하고 진행 상황을 확인합니다. 세무 검토가 필요한 사안은 세무사와 함께 상담합니다.",
     "누가, 언제까지, 무엇을 준비할지"),
    ("결과 점검 · 후속 자문", "협의한 범위에서 실행 결과를 확인하고, 회사 상황 변화에 따라 남은 과제의 우선순위를 조정합니다.",
     "마무리된 일과 다음에 챙길 일"),
]

BOOKS_LIST = [
    (1, "대한민국 CEO를 위한 법인경영의 정석", "지배구조·자본구조·승계를 하나의 시간표로",
     "https://www.yes24.com/product/goods/191020993", "https://vision316.upaper.kr/content/1214801", "https://bookk.co.kr/bookStore/6a0f0f19eb140d31230fc9e2"),
    (2, "사장님들이 몰래 사보는 법인컨설턴트 비밀노트", "가지급금·차명주식·이익잉여금 정리",
     "https://www.yes24.com/product/goods/196555683", "https://vision316.upaper.kr/content/1219960", "https://bookk.co.kr/bookStore/6a9a4372e5c62d28b0b39e16"),
    (3, "재무와 세무의 밸런스 컨설팅", "숫자는 하나, 읽는 눈은 둘",
     "", "https://vision316.upaper.kr/content/1227335", ""),
    (4, "가업승계의 비밀", "증여·상속 전에 해두어야 할 정리",
     "https://www.yes24.com/product/goods/201227993", "https://vision316.upaper.kr/content/1229587", "https://bookk.co.kr/bookStore/6af4880f815950a57845b487"),
    (5, "장특공제 개편 시대의 건물주 생존전략", "건물주·임대법인의 새 기준",
     "https://www.yes24.com/product/goods/194199226", "https://vision316.upaper.kr/content/1215616", ""),
    (6, "삶은 작은 것에서 깊어진다", "서른 해의 문장들 (시집)",
     "https://www.yes24.com/product/goods/199015382", "", "https://bookk.co.kr/bookStore/6ac7a26fa934e09cc844290a"),
    (7, "정책자금·인증·R&D 완전정복", "과제 선정부터 사업계획서까지",
     "https://www.yes24.com/product/goods/195087543", "https://vision316.upaper.kr/content/1215760", "https://bookk.co.kr/bookStore/6a7279d8b6a29216a7dd6f4a"),
    (8, "AI를 활용한 기업인증 실무가이드", "진단부터 GPT 인증 챗봇까지",
     "https://www.yes24.com/product/goods/199460980", "https://vision316.upaper.kr/content/1226876", "https://bookk.co.kr/bookStore/6ad8158b83a633ddc5005170"),
    (9, "2026 노무 핵심가이드", "요건·서류·환수 기준까지",
     "", "", ""),
    (10, "창업과 투자", "성장자금의 구조를 만드는 법",
     "https://www.yes24.com/product/goods/199841203", "https://vision316.upaper.kr/content/1227268", "https://bookk.co.kr/bookStore/6ae01c99ade03c4253e038fc"),
    (11, "AI로 내 경험을 파는 사장님", "경력을 상품으로 만드는 기술",
     "https://www.yes24.com/product/goods/199841175", "https://vision316.upaper.kr/content/1221153", "https://bookk.co.kr/bookStore/6ae2133fc803daaa6959fe27"),
    (12, "인생 시(詩)로 말하다", "47편의 시와 수채화 (시집)",
     "", "https://vision316.upaper.kr/content/1226260", ""),
]

CHECKLIST_LIST = [
    ("①", "법인 설립 체크리스트", "설립 전 · 절차 · 설립 후 1개월"),
    ("②", "자본구조 · 가지급금 점검표", "가지급금 성격 분류와 정리 순서"),
    ("③", "가업승계 준비 점검표", "기본 요건 · 승계자 · 실행"),
    ("④", "지원제도 · 연구소 · 고용지원금 점검표", "연구소·벤처·고용지원 요건"),
    ("⑤", "노무 리스크 점검표", "계약·임금·평가·퇴직 정산"),
]

VIDEOS = [
    ("842QNRhKQS8", "증여 · 가업승계", "100억 증여에 36억 차이? 가업승계 증여세 과세특례 개정, 지금 준비해야 할 5가지"),
    ("S8LCQ0ofZQc", "가족법인 · 투자", "가족법인에 셀프투자했더니 세금 2,631만원↓ | 개인투자조합 A to Z"),
    ("XYyRIsTJ_Jw", "법인세 · 인증", "법인세 줄이는 가장 확실한 방법 | 기업부설연구소·R&D·벤처·이노비즈 로드맵"),
    ("brFiPcdCIu4", "사내근로복지기금", "사내근로복지기금·보수·배당·자사주·병의원 절세, 이거 하나로 다 계산합니다"),
    ("wH8bGhfJKNw", "법인자금", "법인 돈 10억, 세금 6~7%만 내고 가져오는 법"),
]

GALLERY = [
    ("lecture-academy-7.jpg", "법인컨설턴트 아카데미 7기 강좌", "1078x900"),
    ("lecture-hall.jpg", "CEO·실무자 대상 법인경영 강의", "1200x675"),
    ("lecture-whiteboard.jpg", "화이트보드로 푸는 지분·승계 시나리오", "1024x1024"),
    ("lecture-roundtable.jpg", "기업 맞춤 라운드테이블 자문", "1080x1081"),
    ("lecture-special-2018.jpg", "법인 컨설팅 실전 특강", "1250x1250"),
    ("lecture-whiteboard-1.jpg", "법인설립 아카데미 — 지분 설계 실습", "1280x720"),
    ("lecture-lec01.jpg", "법인경영 실무 과정 — 강의 현장", "1024x767"),
    ("lecture-seminar.jpg", "기업 단위 맞춤 세미나", "1280x959"),
    ("consult-desk.jpg", "현장 자문 — 1:1 상담", "960x540"),
    ("lecture-scenario.jpg", "법인세·승계 시나리오 설명", "960x720"),
    ("lecture-academy-2.jpg", "법인설립 아카데미 2기 수료", "1079x627"),
    ("lecture-lec04.jpg", "승계·세무 실전 강의", "1024x1024"),
]

FAQ = [
    ("KbizLab 강민수 기업성장연구소는 어떤 곳인가요?",
     "중소·중견기업 대표와 오너가의 법인경영·지배구조·자본구조·가업승계 전략을 자문하는 컨설팅 연구소입니다. 강민수 대표가 22년간 3,000여 개 기업을 방문하며 쌓은 현장 경험을 바탕으로, 재무와 세무의 균형을 기준으로 실행 순서를 함께 정합니다."),
    ("첫 상담은 어떻게 시작하고 비용이 있나요?",
     "전화(010-8353-6477) 또는 이메일(sunstop7@gmail.com)로 시작합니다. 첫 상담은 무료이며, 현재 고민과 희망 일정을 한 문장으로 알려주시면 됩니다. 재무제표와 주주명부를 처음부터 모두 준비하지 않으셔도 됩니다."),
    ("어떤 분야를 주로 자문하나요?",
     "법인 설립·지분구조, 배당·정관, 가지급금·이익잉여금, 신용등급, 개인사업자 법인전환, 사내근로복지기금, 기업부설연구소·벤처·이노비즈·메인비즈 인증, 나라장터 조달, 병역특례, ISO, R&D·고용지원금·4대보험료·전기요금까지 19개 세부 항목을 다룹니다."),
    ("가업승계는 언제부터 준비해야 하나요?",
     "증여·상속 실행 최소 3~5년 전부터 준비하는 것이 일반적입니다. 승계자 재직 요건, 지분 이전 순서, 증여재원, 사후관리 요건(업종·자산·근로자 유지)을 시간표로 나눠 점검합니다. 개별 사안의 세무 판단은 세무사와 함께 확인합니다."),
    ("세무사·변호사와 어떻게 다른가요?",
     "연구소는 경영·재무·지배구조 관점에서 방안을 설계하고 실행 순서를 정합니다. 세무 신고·법률 판단이 필요한 사안은 세무사·변호사 등 전문가와 협업하며, 자격이 필요한 업무를 대신하지 않습니다."),
    ("저서와 무료 자료는 어디서 볼 수 있나요?",
     "그동안 저서 12권을 출간했습니다. 저서 안내와 무료 실무 체크리스트 5종은 sunstop7-ux.github.io/kbizlab-books 에서, 강의·수강생 자료는 sunstop7-ux.github.io/kbizlab-lecture-kit 에서 확인하실 수 있습니다."),
    ("강의는 어떤 형태로 진행되나요?",
     "CEO 법인경영 특강, 법인컨설턴트 양성 과정, 기업·기관 단위 맞춤 강의가 있습니다. 수강 대상과 인원, 다루고 싶은 주제를 알려주시면 구성과 일정을 안내합니다. 강의 만족도는 수강생 설문 기준 4.9/5.0입니다."),
    ("서울 외 지역도 상담이 가능한가요?",
     "가능합니다. 방문 상담은 서울 서초구 연구소에서 사전 예약제로 운영하며, 기업 현장 방문과 화상 상담도 일정에 따라 진행합니다. 먼저 전화로 상황을 알려주시면 적합한 방식을 안내합니다."),
]

# ---------------------------------------------------------------------------
# helpers
# ---------------------------------------------------------------------------
def esc(s: str) -> str:
    return html.escape(s, quote=False)


def attr(s: str) -> str:
    return html.escape(s, quote=True)


def tel_btn(cls="btn btn--gold", label="전화로 첫 상담하기"):
    return f'<a class="{cls}" href="{TEL_HREF}"><span aria-hidden="true">{ICONS["phone"]}</span>{label}</a>'


def ga4() -> str:
    return """<script async src="https://www.googletagmanager.com/gtag/js?id=G-NZZJG9HS3Y"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-NZZJG9HS3Y');
</script>"""


def jsonld_common() -> dict:
    person = {
        "@type": "Person",
        "@id": SITE + "/#person",
        "name": "강민수",
        "alternateName": ["Kang Minsu", "강민수(KbizLab)"],
        "url": SITE + "/",
        "image": SITE + "/assets/images/portrait-mic.jpg",
        "jobTitle": "법인컨설팅·상속증여·가업승계 전략 컨설턴트 · 기업경영컨설턴트 · 책쓰기강사 · 창업코치 · AI창업컨설턴트 · 법인컨설팅유튜버",
        "description": "강민수는 현재 KbizLab 강민수 기업성장연구소 대표로 활동하는 법인컨설팅·상속증여·가업승계 전략 컨설턴트입니다. 주요 경력으로 씨이오파트너스(주) 대표이사, (주)비즈인터페이스 대표이사, 중기이코노미 기업지원단 본부장, 한경경영지원단 본부장을 거쳤고, 22년간 기업현장 컨설팅으로 3,000여 개 기업을 방문하며 CEO 특강과 법인컨설턴트 양성교육을 진행해 왔습니다. 기업경영컨설턴트·책쓰기강사·창업코치·AI창업컨설턴트로 강의·자문하고, 유튜브 '강민수 기업성장연구소'를 운영하는 법인컨설팅유튜버입니다. 건국대학교 법과대학 법학과를 졸업했고, 한성대학교 지식서비스&컨설팅대학원 스마트융합컨설팅학과 석사과정에 재학 중입니다. 그동안 저서 12권을 출간했습니다.",
        "slogan": "지배구조·자본구조·가업승계를 하나의 시간표로",
        "email": "mailto:" + MAIL,
        "telephone": "+82-10-8353-6477",
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "반포대로 59 선흥빌딩 6층",
            "addressLocality": "서초구",
            "addressRegion": "서울특별시",
            "addressCountry": "KR",
        },
        "worksFor": {"@id": SITE + "/#organization"},
        "alumniOf": [
            {"@type": "CollegeOrUniversity", "name": "건국대학교 법과대학 법학과",
             "alternateName": "Department of Law, College of Law, Konkuk University"},
            {"@type": "CollegeOrUniversity", "name": "한성대학교 지식서비스&컨설팅대학원",
             "department": {"@type": "Organization", "name": "스마트융합컨설팅학과"}},
        ],
        "knowsAbout": [
            "법인컨설팅", "기업경영컨설팅", "가업승계", "증여세 과세특례", "가업상속공제",
            "상속·증여 설계", "지배구조 설계", "자본구조 컨설팅", "비상장주식 보충적 평가",
            "가지급금 인정이자", "이익소각", "장기보유특별공제", "명의신탁 주식", "법인전환",
            "정책자금", "기업부설연구소", "벤처기업확인", "이노비즈", "메인비즈",
            "사내근로복지기금", "나라장터 조달", "병역특례", "ISO 인증",
            "고용지원금", "노무 리스크 점검", "4대보험료", "전기요금 절감",
            "창업 컨설팅", "책쓰기 코칭", "법인컨설팅 유튜브",
        ],
        "sameAs": [YOUTUBE, NAVER, TISTORY, INSTAGRAM, FACEBOOK, GITHUB, LECTURE_KIT, YES24, ALADIN],
    }
    org = {
        "@type": "Organization",
        "@id": SITE + "/#organization",
        "name": "KbizLab 강민수 기업성장연구소",
        "alternateName": "KbizLab",
        "url": SITE + "/",
        "logo": SITE + "/assets/images/og-image.jpg",
        "description": "중소·중견기업 대표와 오너가를 위한 법인경영·지배구조·자본구조·가업승계 전략 자문과 강의.",
        "founder": {"@id": SITE + "/#person"},
        "employee": {"@id": SITE + "/#person"},
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "반포대로 59 선흥빌딩 6층",
            "addressLocality": "서초구",
            "addressRegion": "서울특별시",
            "addressCountry": "KR",
        },
        "email": "mailto:" + MAIL,
        "telephone": "+82-10-8353-6477",
        "sameAs": [YOUTUBE, NAVER, TISTORY, INSTAGRAM, FACEBOOK, GITHUB, LECTURE_KIT],
    }
    service = {
        "@type": "ProfessionalService",
        "@id": SITE + "/#professional-service",
        "name": "KbizLab 강민수 기업성장연구소 — 법인경영·가업승계 컨설팅",
        "url": SITE + "/",
        "image": SITE + "/assets/images/og-image.jpg",
        "description": "법인 설립·지배구조·자본구조·정책자금·기업인증·가업승계·상속증여 전략 자문. 22년 기업 현장 컨설팅, 3,000여 개 기업 방문.",
        "provider": {"@id": SITE + "/#organization"},
        "areaServed": {"@type": "Country", "name": "대한민국"},
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "반포대로 59 선흥빌딩 6층",
            "addressLocality": "서초구",
            "addressRegion": "서울특별시",
            "addressCountry": "KR",
        },
        "telephone": "+82-10-8353-6477",
        "email": "mailto:" + MAIL,
        "openingHoursSpecification": [{
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"],
            "opens": "09:00", "closes": "18:00",
        }],
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": "컨설팅 19개 세부 항목",
            "itemListElement": [
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": it["title"],
                                                    "description": it["tag"]}}
                for it in ITEMS
            ],
        },
    }
    website = {
        "@type": "WebSite",
        "@id": SITE + "/#website",
        "url": SITE + "/",
        "name": "KbizLab 강민수 기업성장연구소",
        "inLanguage": "ko-KR",
        "publisher": {"@id": SITE + "/#organization"},
    }
    faq = {
        "@type": "FAQPage",
        "@id": SITE + "/#faq",
        "mainEntity": [
            {"@type": "Question", "name": q,
             "acceptedAnswer": {"@type": "Answer", "text": a}}
            for q, a in FAQ
        ],
    }
    return {"@context": "https://schema.org", "@graph": [org, person, service, website, faq]}


def head(title, desc, path, jsonld=None, og_type="website", extra_head=""):
    canon = SITE + path
    ld = json.dumps(jsonld, ensure_ascii=False, indent=1) if jsonld else ""
    ld_tag = f'<script type="application/ld+json">\n{ld}\n</script>' if ld else ""
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{title}</title>
<meta name="description" content="{desc}">
<meta name="author" content="강민수">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="{canon}">
<meta property="og:type" content="{og_type}">
<meta property="og:site_name" content="KbizLab 강민수 기업성장연구소">
<meta property="og:title" content="{title}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}/assets/images/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="KbizLab 강민수 기업성장연구소 — 법인경영부터 가업승계까지">
<meta property="og:locale" content="ko_KR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="{title}">
<meta name="twitter:description" content="{desc}">
<meta name="twitter:image" content="{SITE}/assets/images/og-image.jpg">
<meta name="theme-color" content="#0F1E36">
<meta name="format-detection" content="telephone=no">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%230F1E36'/%3E%3Ctext x='32' y='44' font-family='Georgia,serif' font-size='34' fill='%23B89550' text-anchor='middle'%3EK%3C/text%3E%3C/svg%3E">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+KR:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="assets/css/style.css?v={ASSET_VER}">
<script>
document.documentElement.classList.add('js');
setTimeout(function () {{ if (!window.__kbzReady) document.documentElement.classList.remove('js'); }}, 2500);
</script>
{ga4()}
{ld_tag}
{extra_head}
</head>"""


def header_html(root=""):
    nav = [("about", "연구소 소개"), ("services", "주요 서비스"), ("items", "컨설팅 19항목"),
           ("process", "진행 과정"), ("ceo", "대표 소개"), ("books", "저서·강의"),
           ("youtube", "유튜브"), ("reviews", "후기")]
    links = "".join(f'<a href="{root}#{k}">{v}</a>' for k, v in nav)
    mob = "".join(f'<a href="{root}#{k}">{v}<span>0{i+1}</span></a>' for i, (k, v) in enumerate(nav))
    return f"""<a class="skip-link" href="#main">본문 바로가기</a>
<header class="site-header">
  <div class="container">
    <a class="brand" href="{root or './'}" aria-label="KbizLab 강민수 기업성장연구소 홈">
      <span class="brand__mark" aria-hidden="true">K</span>
      <span class="brand__text"><strong>KbizLab</strong><span>강민수 기업성장연구소</span></span>
    </a>
    <nav class="nav" aria-label="주요 메뉴">{links}</nav>
    <div class="header-actions">
      <a class="btn btn--gold btn--sm" href="{TEL_HREF}">전화 상담</a>
      <button class="nav-toggle" type="button" aria-label="메뉴 열기" aria-expanded="false" aria-controls="mobile-menu"><span></span></button>
    </div>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu">
  {mob}
  <a href="tel:01083536477" style="border:0;color:#D8BE8A">전화 {TEL}<span>평일 09:00–18:00</span></a>
  <a href="mailto:{MAIL}" style="border:0;color:#D8BE8A">이메일 {MAIL}<span>24시간 접수</span></a>
  {tel_btn("btn btn--gold", "전화로 첫 상담하기")}
</div>"""


def footer_html():
    return f"""<footer class="site-footer">
  <div class="container">
    <div class="footer__top">
      <div class="footer__brand">
        <a class="brand" href="./">
          <span class="brand__mark" aria-hidden="true">K</span>
          <span class="brand__text"><strong>KbizLab</strong><span>강민수 기업성장연구소</span></span>
        </a>
        <p>법인경영·지배구조·자본구조·가업승계 전략 자문.<br>재무와 세무의 균형을 기준으로 기업의 다음 결정을 함께 설계합니다.</p>
        <p style="margin-top:12px;color:rgba(236,232,222,.45)">{ADDRESS}<br>T. {TEL} · E. {MAIL}</p>
      </div>
      <div class="footer__cols">
        <div class="footer__col">
          <h4>바로가기</h4>
          <a href="./#about">연구소 소개</a>
          <a href="./#services">주요 서비스</a>
          <a href="./#items">컨설팅 19항목</a>
          <a href="./#process">진행 과정</a>
          <a href="./#reviews">후기</a>
        </div>
        <div class="footer__col">
          <h4>자료실</h4>
          <a href="{BOOKS}" target="_blank" rel="noopener">저서 12권</a>
          <a href="{CHECKLISTS}" target="_blank" rel="noopener">무료 체크리스트 5종</a>
          <a href="{LECTURE_KIT}" target="_blank" rel="noopener">강의·수강생 자료실</a>
          <a href="{YOUTUBE}" target="_blank" rel="noopener">유튜브 채널</a>
          <a href="education.html">강의 안내</a>
        </div>
        <div class="footer__col">
          <h4>채널</h4>
          <a href="{NAVER}" target="_blank" rel="noopener">네이버 블로그</a>
          <a href="{TISTORY}" target="_blank" rel="noopener">티스토리</a>
          <a href="{YOUTUBE}" target="_blank" rel="noopener">유튜브</a>
          <a href="{INSTAGRAM}" target="_blank" rel="noopener">인스타그램</a>
          <a href="{FACEBOOK}" target="_blank" rel="noopener">페이스북</a>
          <a href="{GITHUB}" target="_blank" rel="noopener">GitHub</a>
        </div>
      </div>
    </div>
    <div class="footer__bottom">
      <p>운영 KbizLab 강민수 기업성장연구소 · 대표 강민수 · {ADDRESS} · 개인정보 보호책임자 강민수</p>
      <p>© <span data-year>2026</span> KbizLab. All rights reserved. · <a href="privacy.html">개인정보처리방침</a></p>
    </div>
  </div>
</footer>
<script src="assets/js/main.js?v={ASSET_VER}" defer></script>"""


# ---------------------------------------------------------------------------
# index sections
# ---------------------------------------------------------------------------
def hero_html():
    return f"""<section class="hero" id="top">
  <div class="container">
    <div class="hero__grid">
      <div class="hero__copy">
        <p class="hero__kicker">KbizLab 강민수 기업성장연구소</p>
        <h1>법인경영부터 가업승계까지,<br>기업의 <em>다음 결정</em>을<br>함께 설계합니다</h1>
        <p class="hero__lead">재무와 세무의 균형을 살피며, 기업의 지분구조와 성장자금, 가업승계 중 무엇부터 준비할지 대표님과 함께 정합니다.</p>
        <div class="hero__actions">
          {tel_btn("btn btn--gold", "전화로 첫 상담하기")}
          <a class="btn btn--ghost" href="#services">주요 서비스 보기</a>
        </div>
        <p class="hero__note">평일 09:00–18:00 · 첫 상담 무료 · 서울 서초</p>
      </div>
      <figure class="hero__figure">
        <div class="hero__frame">
          <img src="assets/images/portrait-mic.jpg" alt="KbizLab 강민수 기업성장연구소 강민수 대표" width="1448" height="1086" fetchpriority="high">
          <span class="hero__frame-tag">SEOUL · 서초</span>
        </div>
        <div class="hero__badge"><b>강민수</b> KbizLab 대표 · 법인컨설팅 22년</div>
      </figure>
    </div>
    <div class="hero__stats">
      <div class="stat"><p class="stat__label">기업 현장 컨설팅</p><p class="stat__value">22<small>년</small></p></div>
      <div class="stat"><p class="stat__label">방문 기업</p><p class="stat__value">3,000<small>여 개사</small></p></div>
      <div class="stat"><p class="stat__label">누적 출강 기관·기업</p><p class="stat__value">50<small>곳 이상</small></p></div>
      <div class="stat"><p class="stat__label">저서</p><p class="stat__value">12<small>권</small></p></div>
    </div>
  </div>
</section>"""


def about_html():
    fields = [
        ("01", "법인 설립 · 주주 구성 · 지배구조 설계", "지분율과 의결권, 정관을 처음부터 함께"),
        ("02", "재무전략 · 자금구조 · 정책자금 조달", "숫자와 사업계획을 하나로"),
        ("03", "기업인증 · 기업부설연구소 · 정부 R&amp;D", "요건과 신청 시점을 맞춰서"),
        ("04", "민간투자 유치 · 인수합병(M&amp;A)", "기업가치와 희석률을 계산해서"),
        ("05", "가업승계 · 상속증여 전략", "세금보다 순서가 먼저"),
    ]
    fl = "".join(f'<li><span>{n}</span><b>{t}<small>{d}</small></b></li>' for n, t, d in fields)
    return f"""<section class="section" id="about">
  <div class="container">
    <div class="about__grid">
      <div class="about__body reveal">
        <p class="eyebrow">About the Lab</p>
        <h2 class="h2">재무와 세무의 균형으로<br>기업의 다음 단계를 설계합니다</h2>
        <p class="lead">KbizLab 강민수 기업성장연구소는 중소·중견기업 대표의 경영 의사결정을 돕는 컨설팅 연구소입니다. 강민수 대표는 22년간 3,000여 개 기업을 방문하며 자금 조달부터 주주 구성, 후계자 승계까지 기업의 성장 단계마다 달라지는 고민을 현장에서 함께 다뤄 왔습니다.</p>
        <p style="margin-top:18px;color:var(--ink-2);font-size:15px">연구소가 중요하게 여기는 기준은 <strong>재무와 세무의 균형</strong>입니다. 가업승계를 준비할 때도 주식을 언제, 누구에게 넘길지와 함께 회사에 필요한 운영자금과 다음 경영자의 경영권까지 봅니다. 서로 연결된 과제를 한눈에 정리하고, 대표님과 함께 실행 순서를 정합니다.</p>
        <blockquote class="about__pull">“무엇부터 해야 하는지 아는 것만으로,<br>대표의 불안은 절반이 줄어듭니다.”</blockquote>
      </div>
      <div class="reveal" data-delay="120">
        <p class="fields__title">주요 자문 분야</p>
        <ul class="fields">{fl}</ul>
        <div style="margin-top:24px;display:flex;gap:10px;flex-wrap:wrap">
          <a class="btn btn--outline btn--sm" href="#items">컨설팅 19개 항목 보기</a>
          <a class="btn btn--outline btn--sm" href="#process">진행 과정 보기</a>
        </div>
      </div>
    </div>
  </div>
</section>"""


def services_html():
    cards = []
    for i, (title, icon, q, tags, item_key, cta) in enumerate(SERVICES, 1):
        tags_html = "".join(f"<span>{t}</span>" for t in tags)
        if item_key == "journey":
            foot = f'<a class="link-arrow" href="#contact">{cta} {ICONS["arrow"]}</a>'
        elif item_key == "welfare":
            foot = f'<a class="link-arrow" href="education.html">{cta} {ICONS["arrow"]}</a>'
        else:
            foot = f'<button type="button" class="link-arrow" data-item="{item_key}">{cta} {ICONS["arrow"]}</button>'
        cards.append(f"""<article class="service-card reveal" data-delay="{i*40}">
  <div class="service-card__top"><span class="service-card__no">SERVICE {i:02d}</span><span class="service-card__icon">{ICONS[icon]}</span></div>
  <h3>{title}</h3>
  <p class="service-card__q">{q}</p>
  <div class="service-card__list">{tags_html}</div>
  <div class="service-card__foot">{foot}</div>
</article>""")
    return f"""<section class="section section--ivory2" id="services">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow">Services</p>
        <h2 class="h2">지분구조·성장자금·가업승계까지,<br>지금 우리 회사에 필요한 상담을 찾아보세요</h2>
        <p class="lead">여섯 개의 큰 주제로 나누고, 그 아래 19개 세부 항목을 실무 기준으로 정리했습니다. 항목을 누르면 대표님이 자주 받는 질문과 진단 포인트를 보실 수 있습니다.</p>
      </div>
      <a class="btn btn--outline reveal" href="#items">19개 항목 전체 보기 {ICONS["arrow"]}</a>
    </div>
    <div class="service-grid">{''.join(cards)}</div>
  </div>
</section>"""


def items_html():
    blocks = []
    for gid, gtitle, gsub, gdesc in GROUPS:
        its = [it for it in ITEMS if it["group"] == gid]
        cards = "".join(f"""<button type="button" class="item-card" data-item="{it['id']}" aria-haspopup="dialog">
  <span class="item-card__no">{it['no']:02d}</span>
  <span class="item-card__body"><b>{it['title']}</b><small>{it['tag']}</small></span>
  <span class="item-card__arrow">{ICONS["arrow"]}</span>
</button>""" for it in its)
        blocks.append(f"""<div class="group reveal">
  <div class="group-head">
    <span class="group-head__no">GROUP {gid[1]}</span>
    <h3>{gtitle}</h3>
    <p>{gdesc}</p>
    <span class="group-head__count">{len(its)}개 항목</span>
  </div>
  <div class="item-grid">{cards}</div>
</div>""")
    return f"""<section class="section" id="items">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow">Consulting Items</p>
        <h2 class="h2">컨설팅 세부 항목 <em>19</em></h2>
        <p class="lead">단순한 제목 나열이 아니라, 각 항목마다 ① 대표님이 자주 받는 질문 ② 실무 진단 포인트 ③ 필수 준비·유의사항 ④ 관련 저서·무료 체크리스트를 함께 정리했습니다. 항목을 눌러 확인하세요.</p>
      </div>
      {tel_btn("btn btn--gold reveal btn--sm", "내 회사 항목 상담하기")}
    </div>
    <div class="groups">{''.join(blocks)}</div>
    <div class="items-note reveal">
      <p>요건·세제 혜택·지원 금액은 상담 시 확인한 기준일의 법령과 공고로만 안내합니다. 개별 사안의 세무·법률 판단은 세무사·변호사 등 전문가 확인이 필요합니다.</p>
      <a class="link-arrow" href="{CHECKLISTS}" target="_blank" rel="noopener">무료 체크리스트 5종 받기 {ICONS["up-right"]}</a>
    </div>
  </div>
</section>"""


def modal_html():
    datas = []
    for it in ITEMS:
        qs = "".join(f'<div class="qa__item"><p class="qa__q">{q}</p><p class="qa__a">{a}</p></div>' for q, a in it["q"])
        pts = "".join(f"<li><span><b>{b}</b> — {t}</span></li>" for b, t in it["points"])
        care = "".join(f"<li>{c}</li>" for c in it["care"])
        datas.append(f"""<div id="data-{it['id']}" data-title="{attr(it['title'])}" data-kicker="{attr(it['kicker'])}" data-summary="{attr(it['summary'])}" hidden>
  <div class="mblock">
    <p class="mblock__title"><i>1</i>대표님이 자주 받는 질문</p>
    <div class="qa">{qs}</div>
  </div>
  <div class="mblock">
    <p class="mblock__title"><i>2</i>실무 진단 포인트</p>
    <ul class="points">{pts}</ul>
  </div>
  <div class="mblock">
    <p class="mblock__title"><i>3</i>필수 준비 · 유의사항</p>
    <ul class="care">{care}</ul>
  </div>
  <div class="mblock">
    <p class="mblock__title"><i>4</i>관련 저서 · 체크리스트</p>
    <div class="mlink">
      <a href="books.html">{ICONS["doc"]}《{it['book']}》</a>
      <a href="{CHECKLISTS}" target="_blank" rel="noopener">{ICONS["check"]}무료 체크리스트 · {it['checklist']}</a>
      <a href="{TEL_HREF}">{ICONS["phone"]}이 항목 상담하기</a>
    </div>
  </div>
</div>""")
    return f"""<div class="item-data" hidden>{''.join(datas)}</div>
<div class="modal" id="item-modal" role="dialog" aria-modal="true" aria-labelledby="item-modal-title" aria-hidden="true">
  <div class="modal__panel">
    <div class="modal__head">
      <p class="modal__kicker"></p>
      <h2 class="modal__title" id="item-modal-title"></h2>
      <p class="modal__summary"></p>
      <button type="button" class="modal__close" data-close aria-label="닫기">{ICONS["close"]}</button>
    </div>
    <div class="modal__body"></div>
    <div class="modal__foot">
      <p>개별 사안의 세무·법률 판단은 세무사·변호사 등 전문가 확인이 필요합니다.</p>
      <div class="btns">
        <a class="btn btn--gold btn--sm" href="{TEL_HREF}">전화 상담 {TEL}</a>
        <a class="btn btn--outline btn--sm" href="mailto:{MAIL}">이메일 문의</a>
      </div>
    </div>
  </div>
</div>"""


def process_html():
    steps = "".join(f"""<div class="step reveal" data-delay="{i*60}">
  <h3>{t}</h3><p>{d}</p><p class="step__out">확인할 수 있는 것 · <b style="color:#F3EEE2;font-weight:600">{o}</b></p>
</div>""" for i, (t, d, o) in enumerate(PROCESS))
    return f"""<section class="section section--navy" id="process">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow eyebrow--light">How We Work</p>
        <h2 class="h2">첫 상담은 <em>“지금 회사에서 가장 먼저 풀고 싶은 문제가 무엇인가요?”</em>로 시작합니다</h2>
        <p class="lead lead--light">대표님의 이야기를 듣고 기업 진단, 대안 검토, 실행 지원, 결과 점검까지 네 단계로 함께 진행합니다.</p>
      </div>
    </div>
    <div class="process">{steps}</div>
    <div class="process-note reveal">
      {ICONS["shield"]}
      <p><b>세무 검토가 필요한 사안은 세무사와 함께 상담합니다.</b> 법인 설립, 지분 이동, 가업승계처럼 세무 판단이 필요한 경우 실제 전문 세무사와 동석해 살펴봅니다. 첫 상담에서는 현재 고민과 희망 일정만 말씀해 주세요. 재무제표와 주주명부를 처음부터 모두 준비하지 않으셔도 됩니다.</p>
    </div>
  </div>
</section>"""


def ceo_html():
    creds_left = "".join(f"<li>{x}</li>" for x in [
        "씨이오파트너스(주) 대표이사",
        "(주)비즈인터페이스 대표이사",
        "중기이코노미 기업지원단 본부장",
        "한경경영지원단 본부장",
    ])
    creds_right = "".join(f"<li>{x}</li>" for x in [
        "건국대학교 법과대학 법학과 졸업",
        "한성대학교 지식서비스&amp;컨설팅대학원 스마트융합컨설팅학과 석사과정 재학",
        "CEO 특강 및 법인컨설턴트 양성교육",
        "22년 기업현장 컨설팅 · 3,000여 개 기업 방문",
    ])
    chips = "".join(f"<span>{c}</span>" for c in [
        "법인컨설팅", "상속증여", "지배구조", "자본구조", "가업승계",
        "기업경영컨설턴트", "책쓰기강사", "창업코치", "AI창업컨설턴트", "법인컨설팅유튜버",
    ])
    return f"""<section class="section" id="ceo">
  <div class="container">
    <div class="ceo__grid">
      <div class="ceo__figure reveal">
        <img src="assets/images/portrait-main.jpg" alt="KbizLab 강민수 기업성장연구소 강민수 대표 프로필" width="621" height="609">
        <div class="ceo__caption"><b>강민수</b><span>KbizLab 강민수 기업성장연구소 대표</span></div>
      </div>
      <div class="reveal" data-delay="100">
        <p class="eyebrow">Founder</p>
        <h2 class="ceo__name">강민수<small>Kang Minsu</small></h2>
        <p class="ceo__role">KbizLab 강민수 기업성장연구소 대표</p>
        <div class="ceo__body">
          <p>기업 대표님을 만나면 먼저 <strong>“앞으로 회사를 어떻게 이끌고 싶으십니까?”</strong>라고 묻습니다. 같은 가업승계 상담이라도 후계자가 경영을 맡을 시점과 회사에 필요한 운영자금에 따라 준비 순서가 달라지기 때문입니다.</p>
          <p>재무와 세무의 균형을 살펴보며, 기업의 지분구조와 성장자금, 가업승계 중 무엇부터 준비할지 대표님과 함께 정합니다. 현장에서 만난 경영자들의 고민을 바탕으로 《대한민국 CEO를 위한 법인경영의 정석》과 《가업승계의 비밀》을 집필했고, CEO 특강과 법인컨설턴트 양성교육을 진행해 왔습니다.</p>
        </div>
        <div class="creds">
          <div class="creds__col"><h4>주요 경력</h4><ul>{creds_left}</ul></div>
          <div class="creds__col"><h4>학력 · 활동</h4><ul>{creds_right}</ul></div>
        </div>
        <div class="chips">{chips}</div>
        <div class="ceo__actions">
          <a class="btn btn--outline btn--sm" href="books.html">저서 12권 보기</a>
          <a class="btn btn--outline btn--sm" href="{YOUTUBE}" target="_blank" rel="noopener">유튜브 채널 {ICONS["up-right"]}</a>
          <a class="btn btn--outline btn--sm" href="{YES24}" target="_blank" rel="noopener">예스24 저자 페이지 {ICONS["up-right"]}</a>
          <a class="btn btn--outline btn--sm" href="{FACEBOOK}" target="_blank" rel="noopener">페이스북 {ICONS["up-right"]}</a>
        </div>
      </div>
    </div>
  </div>
</section>"""


def books_html():
    picks = [
        ("01", "법인을 운영하면서 무엇을 점검해야 할까?", "대한민국 CEO를 위한 법인경영의 정석"),
        ("02", "자녀에게 지분과 경영권을 언제, 어떻게 넘길까?", "가업승계의 비밀"),
        ("03", "우리 회사에 맞는 정책자금과 인증은 무엇일까?", "정책자금·인증·R&amp;D 완전정복"),
    ]
    picks_html = "".join(f'<div class="book-pick"><i>{n}</i><div><p class="book-pick__q">{q}</p><p class="book-pick__t">《{t}》</p></div></div>' for n, q, t in picks)
    return f"""<section class="section section--ivory2" id="books">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow">Books &amp; Lectures</p>
        <h2 class="h2">저서 12권 · 강의 현장</h2>
        <p class="lead">현장에서 만난 경영자들의 질문을 책으로 정리했습니다. 무료 실무 체크리스트 5종과 함께, 지금 고민하시는 주제부터 골라 보세요.</p>
      </div>
      <a class="link-arrow reveal" href="{BOOKS}" target="_blank" rel="noopener">저서·무료 체크리스트 바로가기 {ICONS["up-right"]}</a>
    </div>
    <div class="books__grid">
      <figure class="books__figure reveal">
        <img src="assets/images/books-collection.jpg" alt="강민수 저자 저서 12권 도서 컬렉션" width="1024" height="1536" loading="lazy">
        <figcaption class="books__cap"><b>저서 12권</b> — 경제경영 8권 · 시문학 4권<br>종이책은 부크크, 전자책은 유페이퍼</figcaption>
      </figure>
      <div class="reveal" data-delay="80">
        <p class="small" style="letter-spacing:.02em">강민수 대표 저서 — 《대한민국 CEO를 위한 법인경영의 정석》 외 11권</p>
        <div class="book-picks">{picks_html}</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:22px">
          <a class="btn btn--navy btn--sm" href="books.html">저서 전체 보기</a>
          <a class="btn btn--outline btn--sm" href="{CHECKLISTS}" target="_blank" rel="noopener">무료 체크리스트 5종</a>
        </div>
        <div class="lecture-stats">
          <div><b>12회</b><span>2025년 강의·특강</span></div>
          <div><b>2,000명</b><span>누적 수강생</span></div>
          <div><b>50곳</b><span>누적 출강 기관·기업</span></div>
          <div><b>4.9<span style="font-size:14px"> / 5.0</span></b><span>강의 만족도(설문)</span></div>
        </div>
      </div>
    </div>
    <div class="gallery-head reveal">
      <div>
        <h3>강의 현장</h3>
        <p>CEO 특강 · 법인컨설턴트 양성과정 · 기업 맞춤 세미나. 사진을 누르면 크게 볼 수 있습니다.</p>
      </div>
      <a class="link-arrow" href="education.html">강의 안내 보기 {ICONS["arrow"]}</a>
    </div>
    <div class="gallery reveal">{"".join(gallery_item(f, c, s) for f, c, s in GALLERY)}</div>
  </div>
</section>"""


def gallery_item(fn, cap, size):
    w, h = size.split("x")
    return f"""<button type="button" class="shot" data-caption="{attr(cap)}" aria-label="{attr(cap)} 크게 보기">
  <img src="assets/images/{fn}" alt="{attr(cap)}" width="{w}" height="{h}" loading="lazy">
  <figcaption>{cap}</figcaption>
</button>"""


def youtube_html():
    cards = []
    for i, (vid, tag, title) in enumerate(VIDEOS, 1):
        cards.append(f"""<a class="yt-card reveal" href="https://www.youtube.com/watch?v={vid}" target="_blank" rel="noopener" data-delay="{i*40}">
  <span class="yt-card__thumb">
    <img src="assets/images/youtube/yt-{i}.jpg" alt="{title}" width="1280" height="720" loading="lazy">
    <span class="yt-card__play"><span>{ICONS["play"]}</span></span>
  </span>
  <span class="yt-card__body">
    <span class="yt-card__tag">{tag}</span>
    <span class="yt-card__title">{title}</span>
    <span class="yt-card__meta">강민수 기업성장연구소 · YouTube</span>
  </span>
</a>""")
    return f"""<section class="section" id="youtube">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow">YouTube</p>
        <h2 class="h2">법인세·증여·사내근로복지기금,<br>영상으로 먼저 확인하세요</h2>
        <p class="lead">기업 현장에서 자주 받는 질문을 법인경영·재무·가업승계 사례로 풀어드립니다. 영상을 보고 궁금한 점은 상담으로 이어가세요.</p>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap" class="reveal">
        <a class="btn btn--outline btn--sm" href="{YOUTUBE_VIDEOS}" target="_blank" rel="noopener">전체 영상</a>
        <a class="btn btn--outline btn--sm" href="{YOUTUBE}" target="_blank" rel="noopener">채널 구독</a>
      </div>
    </div>
    <div class="yt-grid">{"".join(cards)}
      <a class="yt-card yt-card__more" href="{YOUTUBE}" target="_blank" rel="noopener">
        <span class="yt-card__tag">KbizLab YouTube</span>
        <h3>영상으로 먼저 확인하고,<br>상담으로 이어가세요</h3>
        <p>법인경영·가업승계·정책자금·노무 주제를 매주 올립니다. 채널에서 전체 영상을 보실 수 있습니다.</p>
        <span class="link-arrow">채널 바로가기 {ICONS["up-right"]}</span>
      </a>
    </div>
  </div>
</section>"""


def channels_html():
    chans = [
        ("naver", "네이버 블로그", "@sunstop7", NAVER, "법인경영·가업승계 실무 글"),
        ("tistory", "티스토리", "kbizlab.tistory.com", TISTORY, "법령·사례 정리 아카이브"),
        ("youtube", "유튜브", "@KbizLab기업성장연구소", YOUTUBE, "법인세·승계·복지기금 영상"),
        ("instagram", "인스타그램", "@kbizlab", INSTAGRAM, "짧은 실무 카드뉴스"),
        ("facebook", "페이스북", "kangminsoo1", FACEBOOK, "강의·현장 소식"),
    ]
    cards = "".join(f"""<a class="channel" href="{url}" target="_blank" rel="noopener">
  <span class="channel__mark">{ICONS[key]}</span>
  <span class="channel__body"><b>{name}</b><small>{handle}</small><em>{desc}</em></span>
  <span class="channel__arrow">{ICONS["up-right"]}</span>
</a>""" for key, name, handle, url, desc in chans)
    return f"""<section class="section section--tight section--paper" id="channels">
  <div class="container">
    <div class="section-head" style="margin-bottom:22px">
      <div class="section-head__text reveal">
        <p class="eyebrow">Official Channels</p>
        <h2 class="h2" style="font-size:clamp(22px,2.6vw,30px)">다섯 개 채널에서도 만나실 수 있습니다</h2>
        <p class="lead" style="margin-top:12px">블로그·유튜브·SNS에 같은 기준으로 정리해 올립니다. 편한 채널에서 구독해 두시면 새 글과 영상을 놓치지 않으실 수 있습니다.</p>
      </div>
    </div>
    <div class="channel-grid reveal">{cards}</div>
  </div>
</section>"""


def reviews_html():
    data = json.load(open(os.path.join(BASE_DIR, "data", "reviews.json"), encoding="utf-8"))
    items = []
    for r in data:
        name = r["name"].replace("이분 강의에서", "이 강의에서")
        note = ""
        if "(" in name:
            nm, nt = name.split("(", 1)
            name, note = nm.strip(), "(" + nt.strip()
        full = "".join(f"<p>{p.replace('이분 강의에서', '이 강의에서')}</p>" for p in r["full"])
        items.append(f"""<article class="review">
  <div class="review__meta">
    <p class="sector">{r['sector']}</p>
    <p class="who">{name}<span>{note}</span></p>
  </div>
  <div>
    <h3 class="review__q">{r['question']}</h3>
    <p class="review__sum">{r['summary'].replace('이분 강의에서', '이 강의에서')}</p>
    <details class="review__more">
      <summary>후기 전문 보기</summary>
      <div class="review__full">{full}</div>
    </details>
  </div>
</article>""")
    first, rest = items[:5], items[5:]
    return f"""<section class="section section--ivory2" id="reviews">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text reveal">
        <p class="eyebrow">Reviews</p>
        <h2 class="h2">컨설팅·강의 후기</h2>
        <p class="lead">자문을 받은 기업과 강의를 들은 수강생의 경험입니다. 핵심 한두 문장을 먼저 보시고, 「후기 전문 보기」로 펼쳐 읽어 보세요. (개인정보 보호를 위해 성함은 일부 가렸습니다.)</p>
      </div>
    </div>
    <div class="reviews__list">{"".join(first)}</div>
    <div class="reviews__hidden reviews__list" id="reviews-more">{"".join(rest)}</div>
    <div class="reviews__more-wrap">
      <button type="button" class="reviews__more-btn" aria-expanded="false" aria-controls="reviews-more"
        data-closed-label="컨설팅·강의 후기 더 보기 (+9건)">
        <span class="label">컨설팅·강의 후기 더 보기 (+9건)</span>{ICONS["chevron"]}
      </button>
    </div>
    <p class="reviews__note">후기는 개인 경험이며, 결과는 회사 상황에 따라 달라집니다. 특정 성과를 보장하지 않습니다.</p>
  </div>
</section>"""


def contact_html():
    return f"""<section class="section section--navy contact" id="contact">
  <div class="container">
    <div class="contact__grid">
      <div class="reveal">
        <p class="eyebrow eyebrow--light">Contact</p>
        <h2 class="h2">어떤 항목이 맞을지 모르겠다면,<br>회사 상황부터 들려주세요</h2>
        <p class="lead lead--light">회사 상황을 알려 주시면 강민수 대표가 직접 듣고, 먼저 점검할 사항을 안내합니다. 첫 상담은 무료이고, 전화나 이메일로 시작하실 수 있습니다.</p>
        <div class="contact__cards" style="margin-top:32px">
          <a class="ccard" href="{TEL_HREF}">
            <span class="ccard__icon">{ICONS["phone"]}</span>
            <span><span class="ccard__label">전화 상담</span><span class="ccard__value">{TEL}<small>평일 09:00–18:00 · 첫 상담 무료</small></span></span>
          </a>
          <a class="ccard" href="mailto:{MAIL}">
            <span class="ccard__icon">{ICONS["mail"]}</span>
            <span><span class="ccard__label">이메일</span><span class="ccard__value">{MAIL}<small>24시간 접수 · 영업일 기준 1일 내 회신</small></span></span>
          </a>
          <a class="ccard" href="{MAPS}" target="_blank" rel="noopener">
            <span class="ccard__icon">{ICONS["pin"]}</span>
            <span><span class="ccard__label">연구소</span><span class="ccard__value">{ADDRESS}<small>방문 상담은 사전 예약제로 운영합니다</small></span></span>
          </a>
        </div>
      </div>
      <aside class="contact__side reveal" data-delay="100">
        <h3>이렇게 한 문장이면 충분합니다</h3>
        <p class="small" style="color:rgba(236,232,222,.7)">지금 가장 먼저 풀고 싶은 문제를 적어 주세요. 아래는 대표님들이 실제로 많이 보내주신 문의입니다.</p>
        <div class="contact__ex">
          <p>자녀에게 지분을 넘기려는데 무엇부터 준비할까요?</p>
          <p>가지급금이 쌓였는데 어디서부터 정리해야 할까요?</p>
          <p>내년에 연구소를 만들면 세금이 얼마나 줄어들까요?</p>
          <p>직원 10명 규모인데 법인전환이 유리할까요?</p>
        </div>
        <div style="margin-top:22px;display:flex;gap:10px;flex-wrap:wrap">
          {tel_btn("btn btn--gold", "전화로 첫 상담하기")}
          <a class="btn btn--ghost" href="mailto:{MAIL}">이메일로 문의하기</a>
        </div>
        <p class="small">상담 내용은 비밀이 유지되며, 목적 외로 사용하지 않습니다.</p>
      </aside>
    </div>
  </div>
</section>"""


def lightbox_html():
    return f"""<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="강의 사진 크게 보기" aria-hidden="true">
  <button type="button" class="lightbox__close" data-lb-close aria-label="닫기">×</button>
  <button type="button" class="lightbox__nav lightbox__nav--prev" aria-label="이전 사진">‹</button>
  <img alt="">
  <button type="button" class="lightbox__nav lightbox__nav--next" aria-label="다음 사진">›</button>
  <p class="lightbox__cap"></p>
</div>"""


# ---------------------------------------------------------------------------
# pages
# ---------------------------------------------------------------------------
def build_index():
    body = f"""{header_html()}
<main id="main">
{hero_html()}
{about_html()}
{services_html()}
{items_html()}
{process_html()}
{ceo_html()}
{books_html()}
{youtube_html()}
{channels_html()}
{reviews_html()}
{contact_html()}
</main>
{modal_html()}
{lightbox_html()}
{footer_html()}"""
    title = "KbizLab 강민수 기업성장연구소 | 서초 법인경영·가업승계 컨설팅"
    desc = "서울 서초에서 중소기업 대표의 법인경영·지배구조·가업승계를 함께 설계합니다. 22년 현장 컨설팅, 3,000여 개 기업 방문, 저서 12권. 첫 상담 무료."
    out = head(title, desc, "/", jsonld_common()) + "\n<body>\n" + body + "\n</body>\n</html>\n"
    write("index.html", out)


def build_education():
    rows = [
        ("대상", "법인을 운영하는 대표와 경영진", "기업 대표를 상담하는 일을 하려는 실무자와 전문가"),
        ("다루는 내용", "지배구조, 재무, 자금, 승계 등 우리 회사에 바로 적용할 주제", "법인 상담의 기본 개념, 사례 분석, 상담 진행 방식"),
        ("진행 방식", "현장 사례 중심의 강의와 질의응답", "단계별 학습과 실제 상담 사례 토론"),
        ("잘 맞는 경우", "회사의 큰 결정을 앞두고 판단 기준을 세우고 싶은 대표", "법인 컨설팅 분야로 전문성을 넓히려는 분"),
    ]
    trs = "".join(f"<tr><td>{a}</td><td>{b}</td><td>{c}</td></tr>" for a, b, c in rows)
    gallery = ["lecture-academy-7.jpg", "lecture-special-2018.jpg", "lecture-roundtable.jpg", "lecture-hall.jpg", "lecture-seminar.jpg", "lecture-whiteboard-1.jpg"]
    shots = "".join(gallery_item(fn, cap, sz) for fn, cap, sz in GALLERY if fn in gallery)
    body = f"""{header_html()}
<main id="main">
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="위치"><a href="./">홈</a><span>/</span><span>강의 안내</span></nav>
    <h1>현장 사례로 배우는<br>CEO · 법인컨설턴트 교육</h1>
    <p>경영자에게 필요한 내용과 컨설턴트에게 필요한 내용은 다릅니다. 수강 목적을 먼저 듣고 맞는 강의를 안내합니다.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:28px">
      {tel_btn("btn btn--gold", "강의 문의하기")}
      <a class="btn btn--ghost" href="./#ceo">대표 소개 보기</a>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head">
      <div class="section-head__text">
        <p class="eyebrow">Course Types</p>
        <h2 class="h2">CEO 특강과 컨설턴트 양성 과정,<br>이렇게 다릅니다</h2>
        <p class="lead">수강 대상과 목적에 따른 기본 차이만 비교했습니다. 기업 단위 맞춤 강의는 상담 후 구성합니다.</p>
      </div>
    </div>
    <table class="compare">
      <thead><tr><th></th><th>CEO 법인경영 특강</th><th>법인컨설턴트 양성 과정</th></tr></thead>
      <tbody>{trs}</tbody>
    </table>
    <p class="small" style="margin-top:16px">일정, 수강료, 정원 같은 정보는 확정된 내용만 상담에서 안내합니다. 이 페이지에는 확정되지 않은 일정과 숫자를 싣지 않았습니다.</p>

    <div class="prose" style="margin-top:clamp(44px,5vw,64px)">
      <h2>강의 문의 전, 이것만 적어 오세요</h2>
      <ul>
        <li><strong>어떤 분이 들으실 건가요?</strong> 대표, 임원, 실무자, 컨설턴트 등 수강 대상을 적어 주세요.</li>
        <li><strong>가장 궁금한 주제는 무엇인가요?</strong> 지분구조, 재무, 정책자금, 가업승계 등 관심 분야를 알려 주세요.</li>
        <li><strong>개인 수강인가요, 기업 단위인가요?</strong> 회사나 단체 단위라면 대략의 인원과 희망 시기를 적어 주세요.</li>
        <li><strong>수강 후 얻고 싶은 것</strong> — 업무에 바로 쓸 지식인지, 새로운 일을 위한 준비인지 알려 주세요.</li>
      </ul>

      <h2>강의 준비 과정</h2>
      <table>
        <thead><tr><th>단계</th><th>내용</th></tr></thead>
        <tbody>
          <tr><td>1. 수강 목적 확인</td><td>누가 무엇을 위해 듣는지 먼저 이야기 나눕니다.</td></tr>
          <tr><td>2. 강의 유형 안내</td><td>특강, 양성 과정, 기업 맞춤 강의 중 맞는 형태를 안내합니다.</td></tr>
          <tr><td>3. 내용 조율</td><td>기업 단위 강의는 회사 상황에 맞춰 사례와 주제를 조율합니다.</td></tr>
          <tr><td>4. 일정 확정</td><td>장소와 일정을 정해 안내합니다.</td></tr>
        </tbody>
      </table>

      <h2>수강 후 이어지는 일</h2>
      <ul>
        <li><strong>우리 회사 적용 점검</strong> — 배운 내용을 회사 상황에 맞춰 상담으로 확인합니다.</li>
        <li><strong>사례 질문 이어가기</strong> — 강의 후 생긴 질문은 전화·이메일로 문의하실 수 있습니다.</li>
        <li><strong>다음 과정 검토</strong> — 필요하면 심화 주제나 기업 맞춤 강의를 검토합니다.</li>
      </ul>
      <p class="note">강의 자료는 수강생 전용 자료실(<a href="{LECTURE_KIT}" target="_blank" rel="noopener" style="text-decoration:underline">kbizlab-lecture-kit</a>)에서 받으실 수 있습니다. 구독·댓글·구매 인증 등 참여를 확인한 뒤 주소를 보내드립니다.</p>
    </div>

    <div class="gallery-head"><div><h3>강의 현장</h3><p>법인컨설턴트 아카데미 · 실전 특강 · 기업 맞춤 세미나</p></div></div>
    <div class="gallery">{shots}</div>

    <div class="cta-band">
      <div><h2>어떤 강의가 필요한지 들려 주세요</h2><p>대상과 인원, 다루고 싶은 주제를 알려주시면 강민수 대표가 직접 듣고 맞는 강의를 안내합니다.</p></div>
      <div class="btns">{tel_btn("btn btn--gold", "강의 문의하기")}<a class="btn btn--ghost" href="mailto:{MAIL}">이메일 문의</a></div>
    </div>
  </div>
</section>
</main>
{lightbox_html()}
{footer_html()}"""
    title = "CEO·법인컨설턴트 교육 | KbizLab 강민수 기업성장연구소"
    desc = "CEO 법인경영 특강, 법인컨설턴트 양성 과정, 기업 맞춤 강의. 수강 목적에 맞는 과정을 안내합니다. 강의 만족도 4.9/5.0, 누적 출강 50곳 이상."
    write("education.html", head(title, desc, "/education.html", jsonld_common()) + "\n<body>\n" + body + "\n</body>\n</html>\n")


def build_books():
    cards = []
    for no, title, sub, yes, up, bk in BOOKS_LIST:
        links = []
        if yes: links.append(f'<a href="{yes}" target="_blank" rel="noopener">예스24</a>')
        if up: links.append(f'<a href="{up}" target="_blank" rel="noopener">유페이퍼</a>')
        if bk: links.append(f'<a href="{bk}" target="_blank" rel="noopener">부크크</a>')
        if not links:
            links.append('<span style="font-size:11.5px;color:var(--muted)">판매 페이지 준비 중</span>')
        cards.append(f"""<article class="book-item">
  <p class="book-item__no">BOOK {no:02d}</p>
  <h3>《{title}》</h3>
  <p>{sub}</p>
  <div class="book-item__links">{''.join(links)}</div>
</article>""")
    cl = "".join(f"""<div class="book-item">
  <p class="book-item__no">FREE {i+1:02d}</p>
  <h3>{n}</h3>
  <p>{d}</p>
  <div class="book-item__links"><a href="{CHECKLISTS}" target="_blank" rel="noopener">체크리스트 열기 →</a></div>
</div>""" for i, (num, n, d) in enumerate(CHECKLIST_LIST))
    body = f"""{header_html()}
<main id="main">
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="위치"><a href="./">홈</a><span>/</span><span>저서 12권</span></nav>
    <h1>현장의 질문을 책으로,<br>저서 12권</h1>
    <p>법인경영·승계·정책자금·노무·창업·AI까지, 기업 대표가 실제로 막히는 지점을 법령과 사례 순서로 정리했습니다. 종이책은 부크크, 전자책은 유페이퍼에서 만나실 수 있습니다.</p>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:28px">
      <a class="btn btn--gold" href="{CHECKLISTS}" target="_blank" rel="noopener">무료 체크리스트 5종 받기</a>
      <a class="btn btn--ghost" href="{YES24}" target="_blank" rel="noopener">예스24 저자 페이지</a>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="books__grid">
      <figure class="books__figure">
        <img src="assets/images/books-collection.jpg" alt="강민수 저자 저서 12권 도서 컬렉션" width="1024" height="1536">
        <figcaption class="books__cap"><b>저서 12권</b> — 경제경영 8권 · 시문학 4권 · 종이책 부크크 · 전자책 유페이퍼</figcaption>
      </figure>
      <div class="prose" style="margin-top:0">
        <h2 style="margin-top:0">고민하는 주제부터 골라 보세요</h2>
        <p>책은 강의의 순서를 그대로 따릅니다. 지배구조와 자본구조를 먼저 정리하고, 승계와 지원제도로 넘어갑니다. 각 권은 독립적으로 읽을 수 있지만, 두세 권을 함께 보시면 회사의 시간표가 더 분명해집니다.</p>
        <p class="note">저서 안내와 무료 체크리스트는 별개입니다. <strong>무료로 제공되는 것은 실무 체크리스트 5종</strong>이며, 저서는 구매 링크에서 확인하실 수 있습니다.</p>
      </div>
    </div>

    <div class="section-head" style="margin-top:clamp(44px,5vw,64px)">
      <div class="section-head__text"><p class="eyebrow">Books</p><h2 class="h2">저서 12권 전체</h2>
      <p class="lead">가업승계·자본구조·정책자금·노무·창업·AI 활용까지. 제목을 누르면 구매 페이지로 이동합니다.</p></div>
    </div>
    <div class="book-grid">{''.join(cards)}</div>

    <div class="section-head" style="margin-top:clamp(48px,5.4vw,72px)">
      <div class="section-head__text"><p class="eyebrow">Free Checklists</p><h2 class="h2">무료 실무 체크리스트 5종</h2>
      <p class="lead">회원가입 없이 바로 체크하고 인쇄할 수 있습니다. 체크한 항목 중 비어 있는 칸이 이번 분기의 과제입니다.</p></div>
    </div>
    <div class="book-grid">{cl}</div>

    <div class="prose">
      <h2>심화 자료실 — 수강생 · 구매 독자 · 구독자 전용</h2>
      <p>아래 체크리스트는 누구나 무료입니다. 그 위의 실습 자료(강의안 · AI 프롬프트 8종 · 참고자료 전체)는 참여를 확인한 분께 전용 자료실 주소를 따로 보내드립니다.</p>
      <ul>
        <li>책 구매 인증 독자 — 구매 영수증 또는 도서 사진 인증</li>
        <li>유튜브 ‘강민수 기업성장연구소’ 구독 + 댓글 참여</li>
        <li>인스타그램 · 페이스북 팔로우 + 댓글 참여</li>
        <li>강의 수강생 — 수강 과정명과 이름</li>
      </ul>
      <p class="note">신청·인증: <a href="mailto:{MAIL}" style="text-decoration:underline">{MAIL}</a> 또는 {TEL}. 인증 확인 후 전용 자료실 링크를 보내드립니다.</p>
    </div>

    <div class="cta-band">
      <div><h2>어떤 책부터 읽어야 할지 모르겠다면</h2><p>지금 회사의 상황을 한 문장으로 알려주시면, 먼저 볼 책과 점검 항목을 안내합니다.</p></div>
      <div class="btns">{tel_btn("btn btn--gold", "전화 상담")}<a class="btn btn--ghost" href="mailto:{MAIL}">이메일 문의</a></div>
    </div>
  </div>
</section>
</main>
{footer_html()}"""
    title = "저서 12권 · 무료 실무 체크리스트 | KbizLab 강민수 기업성장연구소"
    desc = "강민수 대표 저서 12권(법인경영의 정석, 가업승계의 비밀, 정책자금·인증·R&D 완전정복 등)과 무료 실무 체크리스트 5종. 예스24·유페이퍼·부크크 구매 링크."
    write("books.html", head(title, desc, "/books.html", jsonld_common()) + "\n<body>\n" + body + "\n</body>\n</html>\n")


def build_privacy():
    body = f"""{header_html()}
<main id="main">
<section class="page-hero">
  <div class="container">
    <nav class="breadcrumb" aria-label="위치"><a href="./">홈</a><span>/</span><span>개인정보처리방침</span></nav>
    <h1>개인정보처리방침</h1>
    <p>KbizLab 강민수 기업성장연구소는 상담과 강의 문의 과정에서 받은 개인정보를 목적 범위 안에서만 사용합니다.</p>
  </div>
</section>
<section class="section">
  <div class="container" style="max-width:900px">
    <div class="prose">
      <p>시행일: 2026년 12월 1일</p>

      <h2>1. 수집하는 개인정보 항목</h2>
      <p>전화·이메일·상담 신청을 통해 아래 정보를 제공받을 수 있습니다.</p>
      <ul>
        <li>필수: 성함, 연락처, 이메일 주소</li>
        <li>선택: 회사명, 직위, 상담 주제, 희망 일정</li>
        <li>자동 수집: 접속 기록, 브라우저 정보, 방문 페이지(웹 분석 도구)</li>
      </ul>

      <h2>2. 개인정보의 수집·이용 목적</h2>
      <ul>
        <li>상담 문의 응대 및 일정 조율</li>
        <li>강의·교육 안내와 자료 발송</li>
        <li>서비스 개선을 위한 통계 분석(개인을 식별하지 않는 형태)</li>
      </ul>

      <h2>3. 보유 및 이용 기간</h2>
      <p>상담 종료 후 1년간 보관하며, 이후 지체 없이 파기합니다. 다만 계약·강의 진행 등 별도 이력이 필요한 경우 관련 법령이 정한 기간 동안 보관합니다. 정보주체가 삭제를 요청하면 즉시 파기합니다.</p>

      <h2>4. 제3자 제공</h2>
      <p>원칙적으로 개인정보를 외부에 제공하지 않습니다. 세무·법률 검토를 위해 전문가 협업이 필요한 경우에는 사전에 동의를 받은 범위에서만 제공합니다.</p>

      <h2>5. 처리 위탁</h2>
      <p>현재 개인정보 처리 업무를 외부에 위탁하지 않습니다. 위탁이 발생하면 본 방침을 통해 사전에 공개합니다.</p>

      <h2>6. 정보주체의 권리</h2>
      <p>언제든지 자신의 개인정보 열람·정정·삭제·처리정지를 요청할 수 있으며, 요청은 아래 연락처로 접수하시면 지체 없이 조치합니다.</p>

      <h2>7. 쿠키 및 웹 분석</h2>
      <p>이 사이트는 방문 통계를 위해 Google Analytics(GA4)를 사용합니다. 이 도구는 쿠키를 통해 방문 기록을 수집하지만 개인을 직접 식별하지 않습니다. 브라우저 설정에서 쿠키 저장을 거부할 수 있으며, 이 경우 일부 기능 이용에 제한이 있을 수 있습니다.</p>

      <h2>8. 개인정보 보호책임자</h2>
      <table>
        <tbody>
          <tr><td>성명</td><td>강민수 (KbizLab 강민수 기업성장연구소 대표)</td></tr>
          <tr><td>연락처</td><td>{TEL} · {MAIL}</td></tr>
          <tr><td>주소</td><td>{ADDRESS}</td></tr>
        </tbody>
      </table>

      <h2>9. 고지의 의무</h2>
      <p>본 방침의 내용이 변경되는 경우 시행 7일 전부터 이 페이지를 통해 공지합니다. 다만 정보주체의 권리에 중요한 변경이 있는 경우에는 30일 전에 알립니다.</p>

      <p class="note">본 사이트의 콘텐츠는 일반 정보 제공을 목적으로 하며, 특정 회사에 대한 세무·법률 자문이 아닙니다. 개별 사안은 세무사·변호사·공인노무사 등 해당 전문가의 확인이 필요합니다.</p>
    </div>
  </div>
</section>
</main>
{footer_html()}"""
    title = "개인정보처리방침 | KbizLab 강민수 기업성장연구소"
    desc = "KbizLab 강민수 기업성장연구소의 개인정보처리방침. 수집 항목, 이용 목적, 보유 기간, 정보주체의 권리, 개인정보 보호책임자 안내."
    write("privacy.html", head(title, desc, "/privacy.html") + "\n<body>\n" + body + "\n</body>\n</html>\n")


def build_sitemap():
    today = "2026-12-01"
    urls = [("/", "1.0"), ("/education.html", "0.8"), ("/books.html", "0.8"), ("/privacy.html", "0.3")]
    items = "".join(
        f'  <url><loc>{SITE}{p}</loc><lastmod>{today}</lastmod><changefreq>weekly</changefreq><priority>{pr}</priority></url>\n'
        for p, pr in urls)
    write("sitemap.xml", f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{items}</urlset>\n')
    write("robots.txt", f"""User-agent: *
Allow: /

Sitemap: {SITE}/sitemap.xml
""")
    llms = f"""# KbizLab 강민수 기업성장연구소

> 법인경영·지배구조·자본구조·가업승계 전략 컨설팅 연구소. 서울 서초구. 대표 강민수.
> 22년 기업 현장 컨설팅, 3,000여 개 기업 방문, CEO 특강·법인컨설턴트 양성교육, 저서 12권.

## 핵심 사실
- 명칭: KbizLab 강민수 기업성장연구소 (KbizLab)
- 대표: 강민수 (Kang Minsu) — 법인컨설팅·상속증여·가업승계 전략 컨설턴트, 기업경영컨설턴트, 책쓰기강사, 창업코치, AI창업컨설턴트, 법인컨설팅유튜버
- 주요 경력: 씨이오파트너스(주) 대표이사 · (주)비즈인터페이스 대표이사 · 중기이코노미 기업지원단 본부장 · 한경경영지원단 본부장
- 학력: 건국대학교 법과대학 법학과 졸업 · 한성대학교 지식서비스&컨설팅대학원 스마트융합컨설팅학과 석사과정
- 실적: 기업 현장 컨설팅 22년, 방문 기업 3,000여 개사, 누적 출강 50곳 이상(강의 만족도 4.9/5.0, 수강생 설문), 저서 12권
- 연락처: 010-8353-6477 (평일 09:00–18:00) · sunstop7@gmail.com
- 주소: 서울특별시 서초구 반포대로 59 선흥빌딩 6층
- 첫 상담: 무료

## 주요 페이지
- 홈: {SITE}/
- 컨설팅 19개 세부 항목: {SITE}/#items
- 강의 안내(CEO 특강·법인컨설턴트 양성과정): {SITE}/education.html
- 저서 12권·무료 체크리스트: {SITE}/books.html

## 다루는 분야 (19개)
정관·배당정책, 신용등급관리, 개인사업자 법인전환, 산업재산권 활용, 사내근로복지기금,
기업부설연구소, 벤처기업 확인, 이노비즈, 메인비즈, 나라장터·조달,
병역특례기업 지정, 사회적 기업, 부품소재 전문기업, 뿌리기술 전문기업, ISO 인증,
R&D 컨설팅, 고용지원금, 4대보험료 절감, 전기요금 절감

## 외부 채널
- 저서·무료 체크리스트: {BOOKS}
- 강의·수강생 자료실: {LECTURE_KIT}
- 유튜브: {YOUTUBE}
- 네이버 블로그: {NAVER}
- 티스토리: {TISTORY}
- 인스타그램: {INSTAGRAM}
- 페이스북: {FACEBOOK}

## 유의
- 세무사·변호사·공인노무사·회계사 자격자가 아니며, 세무·법률 자문을 대행하지 않습니다. 개별 사안은 해당 전문가 확인이 필요합니다.
- 지원제도·세제 요건은 개정될 수 있어 상담 시점의 기준일 법령·공고로 안내합니다.
"""
    write("llms.txt", llms)


def write(name, content):
    path = os.path.join(BASE_DIR, name)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)
    print("wrote", name, len(content), "chars")


if __name__ == "__main__":
    build_index()
    build_education()
    build_books()
    build_privacy()
    build_sitemap()
