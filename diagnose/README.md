# /diagnose/ 비밀번호 게이트 — 운영 안내

`https://kbizlab.co.kr/diagnose/`(KbizLab 기업 통합진단)는 첫 화면에서 비밀번호를 받습니다.
이 문서는 **무엇을 막고 무엇을 못 막는지**, 그리고 **비밀번호를 바꾸는 방법**을 적어 둔 것입니다.

## 1. 무엇으로 되어 있나

| 파일 | 역할 |
|---|---|
| `index.html` `<head>` 안 인라인 `<style>`·`<script>` | 잠금 상태(`html.gate-pending`)에서 본문을 그리지 않고, 통과 표시가 있으면 본문을 그린다. JS를 꺼도 본문이 보이지 않는다. |
| `js/gate.js` | 비밀번호를 SHA-256 해시로 비교해 통과시키고, 5회 틀리면 30초 막는다. 통과하면 `sessionStorage`에 표시를 남긴다(탭을 닫으면 다시 잠김). |

- 비밀번호는 **해시로만** 파일에 있습니다(평문 저장 없음). 초기 비밀번호는 앱 보고로 전달했고, 저장소에는 해시만 둡니다.
- 통과 표시는 `sessionStorage`에 두되 화면(문서)마다 새로 생기는 로드 ID를 붙여, **같은 화면 안에서만** 열린 상태가 유지됩니다. **새로고침·새 탭·탭 닫기에서는 다시 잠깁니다.**
- 검색 노출은 `index.html`의 `<meta name="robots" content="noindex,nofollow">`와 루트 `robots.txt`의 `Disallow: /diagnose/`로 막습니다.

## 2. 비밀번호 바꾸는 방법 (1줄 교체)

1. 새 비밀번호의 SHA-256 해시를 구합니다. https 페이지의 브라우저 Console에서 아래 한 줄을 실행하면 64자리 해시가 찍힙니다.
   ```js
   crypto.subtle.digest('SHA-256', new TextEncoder().encode('새비밀번호'))
     .then(b => console.log([...new Uint8Array(b)].map(x => x.toString(16).padStart(2,'0')).join('')))
   ```
2. `js/gate.js`의 `var GATE_HASH = '…';` 한 줄만 그 해시로 바꿉니다.
3. 커밋·push → GitHub Pages 반영(1~2분). `index.html`의 `?v=` 값도 함께 올리면 캐시가 즉시 갱신됩니다.

## 3. 한계 (정직하게)

이 게이트는 **화면을 가리는 잠금**이지 서버 인증이 아닙니다.

- 파일 주소를 아는 사람은 게이트를 거치지 않고 `https://kbizlab.co.kr/diagnose/index.html`·`/diagnose/js/app.js` 등을 직접 열 수 있습니다.
- 브라우저에서 JS를 끄거나 개발자도구로 잠금 클래스를 떼면 내용이 보입니다. (JS를 끈 상태에서 본문이 보이지 않게만 해 두었습니다.)
- `js/gate.js`의 해시는 공개 파일에 들어갑니다. 짧고 흔한 비밀번호는 사전 대입으로 되돌릴 수 있습니다.
- 따라서 **회사 재무 원본·인적사항 같은 민감 자료를 이 화면에 올려 두는 용도로는 부족합니다.** 입력 파일은 서버로 보내지 않고 브라우저 안에서만 처리하므로, 서버에 쌓이는 자료는 없습니다.

## 4. 확실하게 막는 방법 (대표님이 대시보드에서 직접)

### (A) Cloudflare Access — 무료 50명까지

지금 `kbizlab.co.kr`은 **GitHub Pages**를 가리키고 있어서, Cloudflare를 거치지 않는 트래픽에는 Access를 걸 수 없습니다. 아래처럼 **DNS를 Cloudflare로 옮겨(프록시 켜기) Access를 거는** 구성이 필요합니다.

1. Cloudflare에 `kbizlab.co.kr` 존을 추가하고, 가비아 네임서버를 Cloudflare가 준 값으로 바꿉니다(전파 몇 시간).
2. Cloudflare DNS에 `kbizlab.co.kr` → CNAME `sunstop7-ux.github.io` (**프록시 켜기/주황 구름**)로 바꿉니다.
3. Zero Trust → Access → Applications → **Add an application → Self-hosted**, 도메인 `kbizlab.co.kr`, 경로 `diagnose` 입력.
4. Policy: **Allow**, Include → **Emails** → 대표님·직원 이메일(무료 50명까지), 로그인 방법은 **One-time PIN**(이메일 인증).
5. 저장 후 `/diagnose/`에 들어가면 이메일 인증을 먼저 통과해야 열립니다(위 화면 잠금은 그대로 둬도 됩니다).

### (B) 서버 측 검증 — Cloudflare Pages Functions + 환경변수

비밀번호를 파일에 두지 않고 서버에서 확인하는 방식입니다. 호스팅을 Cloudflare Pages로 옮기고 `functions/diagnose/_middleware.js`에서 `context.env.GATE_PW`와 비교한 뒤 쿠키를 주는 형태이며, 비밀번호는 대시보드 **Settings → Variables and Secrets**에만 둡니다. GitHub Pages만 쓰는 동안에는 쓸 수 없습니다.

## 5. 비밀번호 교체 이력

| 일시 | 내용 |
|---|---|
| 2026-12-05 17:20 | 대표님 지정값으로 교체(값은 해시로만 보관) |

## 6. 크레탑360 PDF · 스캔 OCR 입력 (2026-12-05 추가)

입력 4번째 탭이 텍스트 붙여넣기에서 **PDF 업로드 + 실시간 추출**로 넓어졌습니다. 붙여넣기는 그대로 남아 있습니다.

| 파일 | 역할 |
|---|---|
| `js/cretop-pdf.js` | 화면과 이어지는 실행부 — 쪽별 텍스트 읽기, 경로 판정(텍스트/OCR), 진행률, 쪽 렌더·이진화, OCR 숫자·라벨 보정, 값 점검 |
| `js/vendor/cretop-pdf.js` | **크레탑360·SUITE·지원레이더와 같은 파서**(`work/cretop360/js/cretop.js` 복사본). 여기만 고치면 세 사이트의 추출 결과가 함께 바뀝니다 |
| `js/vendor/tesseract/` | Tesseract.js 5.1.1 + tesseract.js-core 5.1.0 (WASM) — `tesseract.min.js` 66KB, `worker.min.js` 124KB, `tesseract-core-simd-lstm.wasm.js` 3.9MB / `tesseract-core-lstm.wasm.js` 3.9MB |
| `js/vendor/tessdata/` | `kor.traineddata.gz`(fast, 1.1MB) · `eng.traineddata.gz`(fast, 1.98MB) |

- **지연 로딩**: 첫 화면에서는 OCR 관련 파일을 하나도 내려받지 않습니다. 스캔 PDF를 올려 OCR 경로로 갈 때만 `tesseract.min.js` → worker → core(WASM 약 3.9MB) → 언어데이터(약 3.1MB)를 이 도메인에서 받습니다. 한 번 받으면 브라우저 캐시(IndexedDB)에 남습니다.
- **외부 호출 없음**: pdf.js·Tesseract 모두 `diagnose/js/vendor/`에서만 부릅니다. 파일은 서버로 나가지 않습니다.
- **상한**: PDF 1개 30MB, 1회 20쪽까지(넘으면 앞 20쪽만 읽고 안내). 쪽을 다 읽을 때마다 canvas와 페이지 객체를 즉시 해제합니다.
- **경로 판정**: 쪽당 유효 글자수가 평균 40자 미만이거나 문서 전체 160자 미만이면 스캔으로 보고 OCR로 넘어갑니다. 텍스트 PDF인데 읽힌 항목이 3개 미만이면 글자 없는 쪽만 골라 OCR을 보탭니다.
- **화면 반영**: 값은 표에서 확인한 뒤 `폼에 반영`을 눌러야 들어갑니다(자동 덮어쓰기 없음). 기존 값이 있으면 `기존값` 칸에 함께 보여 주고, OCR로 읽은 값·값이 서로 안 맞는 항목(자산≠부채+자본 등)은 `확인 필요`로 표시합니다.
- **라이브러리 교체**: 같은 경로에 파일을 바꿔 넣고 `index.html`의 `?v=` 값을 올리면 됩니다. Tesseract 버전을 올릴 때는 `js/cretop-pdf.js`의 `makeWorker` 옵션(`workerPath`·`corePath`·`langPath`)이 새 파일 이름과 맞는지 확인하세요.
- **단위를 못 읽은 경우**: 스캔에서 `재무상태표 (단위: 천원)` 같은 머리글을 인식하지 못하면, 그 아래 자산·부채·자본이 1,000배 큰 값으로 잡힙니다. 이때는 `자산이 매출의 100배를 넘습니다 — 단위 확인` 경고를 띄우고, **해당 값들의 반영 체크를 기본으로 풀어 둡니다**(폼에 1,000배 값이 들어가지 않게). 값은 표에 그대로 보여 주고 `확인 필요`로 남기며, 추정해서 고치지 않습니다. 원본 단위를 보고 직접 입력하는 것이 가장 빠릅니다.
- **원문 보기**: 결과 표 아래 `읽은 글자 보기(원문)`을 펼치면 OCR이 실제로 읽은 글자가 나옵니다. 값이 이상할 때 원인을 확인하는 용도입니다.

## 7. 6대 인증 롱폼 영상 탑재 · 전달용 링크 (2026-12-05 추가)

결과 탭 ① 인증 패널의 각 카드 맨 위에 **롱폼 영상 6편**이 페이지 안에서 바로 재생됩니다(YouTube 임베드 아님, HTML5 `<video>`). 영상 바로 아래에 **수강생·고객 전달용 링크**가 있습니다.

| 순서 | 카드(`data-cert`) | 영상 | 전달용 링크 |
|---|---|---|---|
| 1 | 연구개발전담부서 (`dept`) | `videos/02-rnd-dept.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=02-rnd-dept` |
| 2 | 기업부설연구소 (`lab`) | `videos/01-lab.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=01-lab` |
| 3 | 벤처기업확인 (`venture`) | `videos/03-venture.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=03-venture` |
| 4 | 이노비즈 (`innobiz`) | `videos/04-innobiz.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=04-innobiz` |
| 5 | 메인비즈 (`mainbiz`) | `videos/05-mainbiz.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=05-mainbiz` |
| 6 | 직무발명보상제도 (`jobinv`) | `videos/06-invention.mp4` | `https://kbizlab.co.kr/diagnose/video.html?id=06-invention` |

### 파일 구성

| 경로 | 역할 |
|---|---|
| `js/videos.js` | 영상 목록·카드 매핑·링크 생성 단일 출처(진단툴 카드와 시청 페이지가 함께 씀) |
| `videos/01-lab.mp4` ~ `videos/06-invention.mp4` | 롱폼 영상 6편(합계 약 94MB, 개별 15~17MB — GitHub 100MB/파일 제한 이하) |
| `videos/posters/*.png` | 카드·시청 페이지의 포스터(1920×1080 썸네일) |
| `videos/captions/*.vtt` | 한국어 자막(원본 `.srt`를 WebVTT로 변환, `<track>`으로 제공) |
| `video.html` | **전달용 시청 페이지** — 비밀번호 게이트 없이 `?id=` 영상만 재생, `noindex` |

### 전달 방법

- 각 카드의 `링크 복사` 버튼을 누르면 `https://kbizlab.co.kr/diagnose/video.html?id=…`가 클립보드에 복사됩니다(모바일은 길게 눌러 복사해도 됨).
- `새 창 열기`는 같은 링크를 새 탭에서 엽니다.
- 시청 페이지는 카드와 같은 영상·자막·설명을 보여 주고, 하단에 6편 목록과 `kbizlab.co.kr` 안내가 있습니다. 링크를 받은 수강생·고객은 진단툴 비밀번호를 몰라도 됩니다.
- 시청 페이지와 영상 파일은 `robots.txt`(`Disallow: /diagnose/`)와 `noindex`로 검색에 노출되지 않습니다. 다만 **링크를 아는 사람은 볼 수 있으므로**, 배포 범위는 전달한 사람까지로 관리하세요.

### 영상 교체·추가

1. 같은 이름으로 `videos/` 안의 mp4(포스터·자막 포함)를 바꿔 넣습니다. 이름을 바꿀 때는 `js/videos.js`의 `file`·`poster`·`captions`도 함께 고칩니다.
2. `index.html`의 `?v=` 값을 올려 캐시를 갱신하고 commit·push 합니다(GitHub Pages 반영 1~2분).
3. 영상은 GitHub 단일 파일 100MB를 넘길 수 없습니다. 더 길거나 큰 영상은 화질을 낮춰 mp4(H.264/AAC)로 다시 인코딩하거나 외부 스토리지(Cloudflare R2 등)에 두고 `js/videos.js`의 `file`만 그 주소로 바꿉니다.
