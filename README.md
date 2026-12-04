# KbizLab 강민수 기업성장연구소 — 공식 홈페이지

법인경영·지배구조·자본구조·가업승계 전략 컨설팅 연구소의 공식 웹사이트입니다.
GitHub Pages로 배포되며, 빌드 스크립트로 정적 HTML을 생성합니다.

- 사이트: https://kbizlab.co.kr (GitHub Pages 호스팅, 구 주소 https://sunstop7-ux.github.io/kbizlab/ 는 새 도메인으로 연결)
- 운영: KbizLab 강민수 기업성장연구소 (서울 서초구 반포대로 59 선흥빌딩 6층)
- 문의: 010-8353-6477 · sunstop7@gmail.com

## 구성

| 파일 | 설명 |
|---|---|
| `index.html` | 홈 (연구소 소개 · 6개 서비스 · 19개 세부 항목 모달 · 진행 과정 · 대표 소개 · 저서·강의 · 유튜브 · 후기 14건 · 상담) |
| `education.html` | CEO·법인컨설턴트 교육 안내 |
| `books.html` | 저서 12권 · 무료 체크리스트 5종 |
| `privacy.html` | 개인정보처리방침 |
| `sitemap.xml` / `robots.txt` / `llms.txt` | 검색·GEO |
| `assets/css/style.css` | 디자인 시스템 (라이트 페이퍼 테마 — 네이비 #0D1F3C · 브라스 #B8965A · 페이퍼 #FAF8F3) |
| `assets/js/main.js` | 모달 · 후기 펼치기 · 갤러리 라이트박스 · 12/17 특강 팝업 · 스크롤 리빌 |
| `assets/images/` | 프로필·강의 현장·저서 컬렉션·유튜브 썸네일 (외부 CDN 미의존, 로컬 자산) |
| `build.py` | 페이지 생성 스크립트 (내용 수정 후 `python3 build.py`). 첫 화면 홍보 팝업은 `LECTURE_POPUP` 설정 — `on=False` 이거나 `end`(2026-12-18 00:00)가 지나면 뜨지 않습니다. |
| `data/reviews.json` | 후기 데이터 |
| `scripts/verify_lecture_popup.py` | 특강 팝업 검수 (데스크톱·모바일·종료일·타 페이지 회귀) |

## 수정 방법

1. `build.py`의 `ITEMS`(19개 항목) · `BOOKS_LIST` · `FAQ` 등을 고칩니다.
2. `python3 build.py` 실행 → HTML·sitemap·llms.txt 재생성.
3. 커밋 후 push하면 GitHub Pages에 반영됩니다.

## 콘텐츠 기준

- 현직: `KbizLab 강민수 기업성장연구소 대표` (단독)
- 주요 경력: 씨이오파트너스(주) 대표이사 → (주)비즈인터페이스 대표이사 → 중기이코노미 기업지원단 본부장 → 한경경영지원단 본부장
- 수치: 기업 현장 컨설팅 22년 · 방문 기업 3,000여 개사 · 강의 50곳 이상(만족도 4.9/5.0) · 저서 12권
- 세무사·변호사·공인노무사 자격 표현은 사용하지 않습니다. 지원제도·세제 요건은 상담 시점 기준으로 안내합니다.
