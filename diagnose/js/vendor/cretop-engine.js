/* ============================================================================
 * [복사본] work/cretop360/js/engine.js — 원본 수정 금지(읽기 전용)
 *  · 변경: export 목록에 succLimit 한 개만 추가 (기업통합진단 승계 계산에서 사용)
 *  · 그 밖의 계산식·주석·상수는 원본과 동일합니다(2026-12-05 기준).
 * ========================================================================== */
/* ============================================================================
 *  CRETOP 360 · engine.js
 *  순수 계산 레이어. DOM을 건드리지 않는다. (입력 → 출력)
 *  - 재무지표 산식 / 100점 환산 / 등급 상한 매트릭스
 *  - 세액: 소득세 누진, 증여세, 법인세
 *  - 정책자금·인증 요건 판정 데이터
 *  - 크레탑 PDF 텍스트 파서
 *  주의: 세율·공제한도를 바꿀 때는 docs/sources.md의 근거를 함께 갱신할 것.
 * ========================================================================== */
'use strict';

/* ───────────── 유틸 · 상태 ───────────── */
const won = n => (n==null || isNaN(n)) ? '—' : Math.round(n).toLocaleString('ko-KR');

const eok = n => (n==null || isNaN(n)) ? '—' : (n/1e8).toFixed(n>=1e9?0:1);

const pct = (n,d=1) => (n==null||isNaN(n)||!isFinite(n)) ? '—' : n.toFixed(d)+'%';

const mul = (n,d=1) => (n==null||isNaN(n)||!isFinite(n)) ? '—' : n.toFixed(d)+'배';

const clamp = (n,a,b)=>Math.max(a,Math.min(b,n));

const esc = s => String(s??'').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const state = {
  view:'home',
  ui:{ inputMode:'cret', manualTab:'gen', finUnit:'1e6', parseOpen:true },
  company:{
    name:'한빛정밀 주식회사', repName:'', industry:'제조 · 자동차부품', upjong:'', founded:'2009-03',
    employees:42, size:'소기업', capital:500000000, repOwn:62, spouseOwn:0, relatedOwn:0,
    export:true, venture:false, innobiz:false, mainbiz:false, lab:false,
    /* 연구소 시설(미인정 기업의 사전 점검용) — 기업부설연구소법 시행규칙 §2② */
    labSpace:false, labEquip:false, labLegal:false,
    patents:3, researchers:2, rndRatio:3.1, taxYear:'2025'
  },
  fin:{
    revenue:12800000000, revenuePrev:11200000000,
    opIncome:840000000, opIncomePrev:610000000,
    netIncome:560000000,
    assets:9600000000, liabilities:5800000000, equity:3800000000,
    curAssets:4400000000, curLiab:3300000000,
    cash:620000000, shortDebt:1200000000, longDebt:900000000,
    interest:115000000, receivable:1800000000, inventory:1400000000,
    depreciation:310000000,
    creditGrade:'',
    /* ── 가결산 재무제표에서 함께 읽는 계정 (없으면 null) ── */
    closingDate:'', provisional:false,
    nonCurAssets:null, nonCurLiab:null,
    cogs:null, grossProfit:null, sga:null,
    nonOpIncome:null, interestIncome:null, nonOpExpense:null,
    pretax:null, taxExpense:null, retainedEarnings:null
  },
  extra:{
    loanToRep:320000000,      // 가지급금
    borrowedShares:18,        // 차명주 지분 %
    shareValue:1200000,       // 1주 평가액
    totalShares:200000,
    dividendPool:300000000,   // 배당 재원
    giftAmount:1500000000,    // 증여 예정액
    successionYears:17,       // 가업 경영기간
    familyCorp:true,
    welfareFund:'미설정', pension:'DB', breakeven:''
  }
};

/* 초기값 스냅샷 — '입력 초기화'가 되돌릴 기준 */
const STATE_INIT = JSON.parse(JSON.stringify(state));

const NAV = [
  {k:'input', n:'00', t:'데이터 진단', g:'INPUT'},
  {k:'fin',   n:'01', t:'재무 건전성', g:'DIAGNOSIS'},
  {k:'grade', n:'02', t:'신용등급 분석', g:''},
  {k:'fund',  n:'03', t:'정책자금 매칭', g:''},
  {k:'cert',  n:'04', t:'인증 갭분석', g:'GROWTH'},
  {k:'tax',   n:'05', t:'절세 시뮬레이터', g:''},
  {k:'succ',  n:'06', t:'승계 전략', g:''},
  {k:'risk',  n:'07', t:'리스크 정리', g:'RISK'},
  {k:'ip',    n:'08', t:'특허 · 직무발명', g:''},
  {k:'report',n:'09', t:'종합 리포트', g:'OUTPUT'},
  {k:'rpt',   n:'10', t:'고객 리포트(A4)', g:''},
  {k:'upg',   n:'11', t:'등급 개선 전후', g:'OUTPUT'}
];

const TITLES = {
  home:['CRETOP 360 / SOLUTION','솔루션 홈'],
  input:['00 / DATA INTAKE','데이터 진단'], fin:['01 / FINANCIAL DIAGNOSIS','재무 건전성 진단'],
  grade:['02 / CREDIT PROFILE','신용등급 분석'], fund:['03 / POLICY FUND','정책자금 매칭'],
  cert:['04 / CERTIFICATION GAP','인증 갭분석'], tax:['05 / TAX SIMULATOR','절세 시뮬레이터'],
  succ:['06 / SUCCESSION','승계 전략'], risk:['07 / RISK CLEANUP','리스크 정리'],
  ip:['08 / IP & EMPLOYEE INVENTION','특허 · 직무발명'], report:['09 / FINAL REPORT','종합 리포트'],
  rpt:['10 / CLIENT REPORT','고객 납품용 리포트 · A4 29p'],
  upg:['11 / GRADE UPLIFT','신용등급 개선 전후']
};

/* ───────────── 재무 진단 엔진 ───────────── */
function finCalc(f){
  const debtRatio = f.equity>0 ? f.liabilities/f.equity*100 : null;
  const curRatio  = f.curLiab>0 ? f.curAssets/f.curLiab*100 : null;
  const icr       = f.interest>0 ? f.opIncome/f.interest : null;
  const opMargin  = f.revenue>0 ? f.opIncome/f.revenue*100 : null;
  const netMargin = f.revenue>0 ? f.netIncome/f.revenue*100 : null;
  const roe       = f.equity>0 ? f.netIncome/f.equity*100 : null;
  const roa       = f.assets>0 ? f.netIncome/f.assets*100 : null;
  const borrowDep = f.assets>0 ? (f.shortDebt+f.longDebt)/f.assets*100 : null;
  const growth    = f.revenuePrev>0 ? (f.revenue-f.revenuePrev)/f.revenuePrev*100 : null;
  const dso       = f.revenue>0 ? f.receivable/f.revenue*365 : null;
  const dio       = f.revenue>0 ? f.inventory/f.revenue*365 : null;
  const ebitda    = (f.opIncome==null) ? null : f.opIncome + (f.depreciation||0);
  const netDebt   = (f.shortDebt==null && f.longDebt==null) ? null
                    : (f.shortDebt||0)+(f.longDebt||0)-(f.cash||0);
  const altman = (()=>{
    if(!f.assets || !f.liabilities || !f.equity) return null;
    const wc=(f.curAssets-f.curLiab)/f.assets;
    const re=(f.equity*0.45)/f.assets;
    const ebit=f.opIncome/f.assets;
    const eq=f.equity/f.liabilities;
    const s=f.revenue/f.assets;
    return 0.717*wc+0.847*re+3.107*ebit+0.420*eq+0.998*s;
  })();
  return {debtRatio,curRatio,icr,opMargin,netMargin,roe,roa,borrowDep,growth,dso,dio,ebitda,netDebt,altman};
}
// band: 0=우수 1=양호 2=주의 3=위험

const BANDS = {
  debtRatio:[[100,'우수',0],[200,'양호',1],[300,'주의',2],[1e9,'위험',3]],
  curRatio:[[70,'위험',3],[100,'주의',2],[150,'양호',1],[1e9,'우수',0]],
  icr:[[1,'위험',3],[2,'주의',2],[5,'양호',1],[1e9,'우수',0]],
  opMargin:[[0,'위험',3],[5,'주의',2],[10,'양호',1],[1e9,'우수',0]],
  roe:[[0,'위험',3],[8,'주의',2],[15,'양호',1],[1e9,'우수',0]],
  borrowDep:[[20,'우수',0],[40,'양호',1],[60,'주의',2],[1e9,'위험',3]],
  growth:[[0,'위험',3],[5,'주의',2],[20,'양호',1],[1e9,'우수',0]],
  dso:[[60,'우수',0],[90,'양호',1],[120,'주의',2],[1e9,'위험',3]]
};

function band(key,val){
  if(val==null||!isFinite(val)) return {label:'—',lvl:2};
  const asc = ['curRatio','icr','opMargin','roe','growth'].includes(key);
  const rows = BANDS[key];
  if(asc){ let prev=null; for(const [limit,label,lvl] of rows){ if(val<limit) return {label,lvl}; } }
  else { for(const [limit,label,lvl] of rows){ if(val<=limit) return {label,lvl}; } }
  return {label:'—',lvl:2};
}

const LVL_COLOR = ['var(--teal)','var(--blue)','var(--amber)','var(--red)'];

const LVL_CHIP = ['ok','blue','warn','bad'];

function finScore(f,r){
  // 각 지표 0~100 환산
  const lin=(v,a,b)=>clamp((v-a)/(b-a)*100,0,100);
  const s={};
  s.debtRatio = r.debtRatio==null?50:clamp(100-(r.debtRatio-60)*0.28,0,100);
  s.curRatio  = r.curRatio==null?50:lin(r.curRatio,50,180);
  s.icr       = r.icr==null?50:lin(r.icr,0.5,6);
  s.opMargin  = r.opMargin==null?50:lin(r.opMargin,-2,14);
  s.roe       = r.roe==null?50:lin(r.roe,-3,20);
  s.borrowDep = r.borrowDep==null?50:clamp(100-(r.borrowDep-10)*1.6,0,100);
  s.growth    = r.growth==null?50:lin(r.growth,-10,25);
  s.dso       = r.dso==null?50:clamp(100-(r.dso-40)*0.8,0,100);
  const W={debtRatio:.20,curRatio:.12,icr:.18,opMargin:.14,roe:.14,borrowDep:.10,growth:.07,dso:.05};
  let total=0; for(const k in W) total += s[k]*W[k];
  return {total:Math.round(total),parts:s};
}

const GRADES=[[85,'A+','최우량'],[75,'A','우량'],[65,'B+','양호'],[55,'B','보통'],[45,'C','주의'],[0,'D','위험']];

const GRADE_OF = sc => GRADES.find(g=>sc>=g[0])[1];

function creditEstimate(f,r,score){
  let idx = [92,86,81,76,70,65,60,55,50,45,40,35,30,25,20,0].findIndex(v=>score>=v);
  const ladder=['AAA','AA+','AA','A+','A','A-','BBB+','BBB','BBB-','BB+','BB','BB-','B+','B','B-','CCC'];
  let g = ladder[clamp(idx,0,ladder.length-1)];
  let cap = 0; // 0=없음
  if(r.debtRatio>500) cap=Math.max(cap,15);
  else if(r.debtRatio>300) cap=Math.max(cap,12);
  if(r.icr!=null && r.icr<1) cap=Math.max(cap,11);
  if(r.icr!=null && r.icr<0.5) cap=Math.max(cap,13);
  if(f.equity!=null && f.equity<=0) cap=15;
  const gi=ladder.indexOf(g);
  if(gi<cap) g=ladder[cap];
  const spread = {AAA:-0.6,'AA+':-0.5,'AA':-0.45,'A+':-0.35,'A':-0.3,'A-':-0.2,'BBB+':-0.05,'BBB':0,'BBB-':0.15,'BB+':0.5,'BB':0.9,'BB-':1.4,'B+':2.2,'B':3.2,'B-':4.5,'CCC':6.5}[g];
  return {grade:g, spread:spread??6.5};
}

function F(){ return state.fin; }

function compute(){ const r = finCalc(F()); const s = finScore(F(),r); const c = creditEstimate(F(),r,s.total); return {r,s,c}; }

/* ───────────── 절세 엔진 ───────────── */
const ETAX=[[1.4e7,.06,0],[5e7,.15,1.26e6],[8.8e7,.24,5.76e6],[1.5e8,.35,1.544e7],[3e8,.38,1.994e7],[5e8,.40,2.594e7],[1e9,.42,3.594e7],[Infinity,.45,6.594e7]];

function incomeTax(b){ if(b<=0) return 0; for(const [l,r,d] of ETAX) if(b<=l) return Math.max(0,b*r-d); return 0; }

function incTaxTotal(b){ return incomeTax(b)*1.1; }

const GBR=[[1e8,.10,0],[5e8,.20,1e7],[1e9,.30,6e7],[3e9,.40,1.6e8],[Infinity,.50,4.6e8]];

function giftTaxOf(base){ if(base<=0) return 0; for(const [l,r,d] of GBR) if(base<=l) return Math.max(0,base*r-d); return 0; }

/* 법인세 과세표준 구간별 누진세율·누진공제 (지방소득세 제외)
   · 2025 사업연도까지: 2억 이하 9% / 200억 이하 19%−2천만 / 3,000억 이하 21%−4.2억 / 초과 24%−94.2억
   · 2026-01-01 이후 개시 사업연도부터 각 구간 1%p 인상: 10% / 20% / 22% / 25%
     (법인세법 §55, 2025-12-23 개정 법률 제21217호. 누진공제는 동일)
   어느 표를 쓸지는 진단 대상 사업연도(state.company.taxYear, 결산기준일에서 설정)로 정한다. */
const CTAX_2025=[[2e8,.09,0],[2e10,.19,2e7],[3e11,.21,4.2e8],[Infinity,.24,9.42e9]];
const CTAX_2026=[[2e8,.10,0],[2e10,.20,2e7],[3e11,.22,4.2e8],[Infinity,.25,9.42e9]];
const CTAX=CTAX_2026;   // 현행(2026 사업연도 이후) 구간표

function corpTaxYear(){
  const y=parseInt(state.company && state.company.taxYear,10);
  return isFinite(y) ? y : new Date().getFullYear();
}
function corpTax(b, year){
  if(!(b>0)) return 0;
  const T=((year==null ? corpTaxYear() : year) >= 2026) ? CTAX_2026 : CTAX_2025;
  for(const [l,r,d] of T){ if(b<=l) return Math.max(0, b*r-d); }
  return 0;
}

/* ── 배당소득 과세 ─────────────────────────────────────────────
   2,000만원(금융소득 종합과세 기준) 이하: 15.4% 분리과세.
   2,000만원 초과: 소득세법 §62 비교과세 — 두 방식 중 **큰 금액**을 적용한다.
     ① 종합과세: 2,000만×14% + (초과분 + 다른 종합소득)×기본세율
     ② 분리과세: 총배당×14%
   (지방소득세 10% 포함 = 아래 값에 1.1이 반영된 incTaxTotal 사용)
   otherIncome(근로·사업소득 과세표준)이 클수록 ①이 커져 추가 부담이 생깁니다. */
const FIN_INCOME_LIMIT = 2e7;
const DIV_SEP_RATE = 0.154;

function dividendTax(total, otherIncome){
  const t = Number(total)||0;
  if(!(t>0)) return 0;
  if(t<=FIN_INCOME_LIMIT) return t*DIV_SEP_RATE;
  const other = Math.max(0, Number(otherIncome)||0);
  const over = t-FIN_INCOME_LIMIT;
  const comprehensive = FIN_INCOME_LIMIT*DIV_SEP_RATE + (incTaxTotal(other+over) - incTaxTotal(other));
  const separate = t*DIV_SEP_RATE;
  return Math.max(comprehensive, separate);
}

const dividendNet = (total, otherIncome) => (Number(total)||0) - dividendTax(total, otherIncome);
/* 2,000만원 초과 = 금융소득 종합과세 대상 */
function dividendIsComprehensive(total){ return (Number(total)||0) > FIN_INCOME_LIMIT; }

/* ───────────── 정책자금 · 인증 판정 ───────────── */
function coMeta(){
  const co=state.company, f=F(), {r,c}=compute();
  const fy = parseInt(String(co.founded||'').slice(0,4));
  const yrs = isFinite(fy) ? Math.max(0, new Date().getFullYear()-fy) : 0;
  const revAmt = Number(f.revenue)||0;
  const smallBiz = revAmt<=1e10 && co.employees<50;
  const tiny = co.employees<5 || revAmt<=1e9;
  return {co,f,r,c,yrs,smallBiz,tiny, mfg:String(co.industry||'').includes('제조'), rev:revAmt/1e8};
}

function PF_LIST(m){
  const {co,f,r,c,yrs,mfg,rev} = m;
  const goodGrade = ['AAA','AA+','AA','A+','A','A-','BBB+','BBB'].includes(c.grade);
  return [
    {inst:'중진공', name:'혁신성장지원자금', tag:'시설·운전',
     limit:'최대 100억원', rate:'정책금리 (변동)',
     rule:()=> mfg && yrs>=3 ? ['ok',`제조업 ${yrs}년 · 성장단계 지원 대상`] : ['no','제조업 3년 이상 요건 미충족'],
     docs:['사업계획서','재무제표 3개년','공장등록증(해당시)']},
    {inst:'중진공', name:'신시장진출지원자금', tag:'수출·판로',
     limit:'최대 100억원', rate:'정책금리',
     rule:()=> co.export ? ['ok','수출 실적 보유 — 우대 가능'] : ['cond','수출계획서 제출 시 신청 가능'],
     docs:['수출실적증명','신시장 진출계획서']},
    {inst:'중진공', name:'긴급경영안정자금', tag:'일시적 경영애로',
     limit:'최대 30억원', rate:'정책금리',
     rule:()=> (r.growth!=null&&r.growth<-10) ? ['ok','매출 급감 확인'] : ['cond','매출 10% 이상 감소 등 사유 발생 시'],
     docs:['경영애로 소명자료','매출 감소 증빙']},
    {inst:'중진공', name:'C1 자금 (창업·초기)', tag:'단계별 트랙',
     limit:'기관 공고 기준', rate:'정책금리',
     rule:()=> yrs<=7 ? ['ok',`업력 ${yrs}년 — 초기 단계 트랙 해당`] : ['no','업력 7년 초과 — C2 트랙 검토'],
     docs:['사업자등록증','창업일 확인서']},
    {inst:'중진공', name:'C2 자금 (성장·확장)', tag:'단계별 트랙',
     limit:'기관 공고 기준', rate:'정책금리',
     rule:()=> yrs>7 ? ['ok',`업력 ${yrs}년 — 성장단계 트랙 해당`] : ['cond','업력 7년 미만은 C1 우선'],
     docs:['성장계획서','재무제표']},
    {inst:'소진공', name:'일반경영안정자금', tag:'소상공인',
     limit:'최대 7천만원', rate:'정책금리',
     rule:()=> m.tiny ? ['ok','소상공인 규모 해당'] : ['no',`상시 ${co.employees}명 · 매출 ${rev.toFixed(1)}억 — 소상공인 기준 초과`],
     docs:['소상공인 확인서','매출 증빙']},
    {inst:'소진공', name:'성장기반자금', tag:'소상공인',
     limit:'최대 1억원', rate:'정책금리',
     rule:()=> m.tiny ? ['ok','소상공인 규모 해당'] : ['no','소상공인 기준 초과'],
     docs:['사업계획서']},
    {inst:'신용보증재단', name:'소상공인 보증', tag:'보증',
     limit:'최대 7천만원', rate:'보증료 1% 내외',
     rule:()=> m.tiny ? ['ok','지역신보 보증 대상'] : ['no','소기업·소상공인 규모 아님'],
     docs:['보증신청서','사업장 임대차계약서']},
    {inst:'신용보증기금', name:'일반보증', tag:'보증',
     limit:'매출·신용 기반', rate:'보증료 0.5~1.5%',
     rule:()=> goodGrade ? ['ok',`${c.grade} 등급 — 보증 심사 유리`] : ['cond',`${c.grade} 등급 — 보증료 할증 가능`],
     docs:['재무제표','부채현황','사업계획서']},
    {inst:'기술보증기금', name:'기술보증', tag:'기술담보',
     limit:'기술평가 등급 연동', rate:'보증료 우대',
     rule:()=> co.patents>0 ? ['ok',`특허 ${co.patents}건 — 기술평가 대상`] : ['cond','특허·연구소 보유 시 유리'],
     docs:['특허등록증','기술설명서','연구소 인정서(해당시)']},
    {inst:'산업은행', name:'시설자금 대출', tag:'설비투자',
     limit:'투자계획 연동', rate:'시장금리',
     rule:()=> goodGrade ? ['cond','설비투자 계획 수립 시 신청'] : ['cond','등급 개선 후 신청 권장'],
     docs:['투자계획서','설비 견적서']},
    {inst:'한국은행', name:'금융중개지원대출', tag:'은행 경유',
     limit:'취급은행 심사', rate:'기준금리 연동',
     rule:()=> ['ok','중소기업 지원 한도 — 거래은행 통해 신청'],
     docs:['거래은행 상담','중소기업 확인서']},
    {inst:'중기부', name:'제조혁신바우처', tag:'컨설팅·솔루션',
     limit:'최대 4,500만원', rate:'자부담 10~30%',
     rule:()=> mfg && co.employees>=3 ? ['ok','제조 중소기업 — 신청 가능'] : ['no','제조업·상시근로자 요건 미충족'],
     docs:['혁신계획서','공정 진단서']},
    {inst:'중기부', name:'수출바우처', tag:'수출 마케팅',
     limit:'최대 1억원', rate:'자부담 10~30%',
     rule:()=> co.export ? ['ok','수출 중소기업 — 우대'] : ['cond','수출 준비기업도 신청 가능(하위 트랙)'],
     docs:['수출실적증명','바우처 사업계획서']},
    {inst:'특허청', name:'특허바우처', tag:'IP 사업화',
     limit:'최대 5,000만원', rate:'자부담 20~30%',
     rule:()=> co.patents>0 ? ['ok',`보유특허 ${co.patents}건 활용 가능`] : ['cond','특허 출원·보유 필요'],
     docs:['특허원부','사업화 계획서']}
  ];
}

/* ───────────── 인증 요건 (2026-12-05 현행 법규정) ─────────────
   · 기업부설연구소 — 「기업부설연구소등의 연구개발 지원에 관한 법률」(2026-02-01 시행) §7,
     시행령 §6①, 시행규칙 §2. 연구개발비 비율(매출 대비 %) 요건은 법령에 없다.
   · 벤처기업 — 「벤처기업육성에 관한 특별법」 §2의2①, 시행령 §2의3,
     벤처기업확인요령(중소벤처기업부 고시 제2026-68호, 2026-08-20 시행) 별표1.
   · 이노비즈 — 기술혁신형 중소기업(Inno-Biz) 제도 운영규정(고시 제2026-44호, 2026-06-22 시행).
   · 메인비즈 — 경영혁신형 중소기업(Main-Biz) 제도 운영규정(고시 제2026-45호, 2026-06-22 시행).
   요건을 고칠 때는 docs/인증-신청-매뉴얼/기준데이터.json 의 수치와 함께 맞춘다. */
const CERT_ASOF = '2026-12-05';

/* 중소기업기본법 §2 — 중견기업·대기업만 중소기업이 아니다(중견후보기업은 중소기업) */
function isSMECompany(){
  const s = state.company.size || '';
  return s!=='중견기업' && s!=='대기업';
}

/* 연구전담요원 최소 인원 — 기업부설연구소법 시행령 §6①1 (벤처기업은 규모와 무관하게 2명) */
function labStaffNeed(m){
  const co = state.company;
  if(co.venture) return {need:2, basis:'벤처기업'};
  const s = co.size || '소기업';
  if(s==='대기업')                     return {need:10, basis:'그 밖의 기업'};
  if(s==='중견기업')                   return {need:7,  basis:'중견기업'};
  if(s==='중기업'||s==='중견후보기업')  return {need:5,  basis:'중기업'};
  if((m?m.yrs:99)<3)                   return {need:2,  basis:'소기업 창업 3년까지'};
  return {need:3, basis:'소기업'};
}

/* 업종별 연구개발비 비율 — 벤처기업확인요령(고시 제2026-68호) 별표1, 총매출 구간별 */
const VENTURE_RND_TABLE = [
  {re:/(소프트웨어|프로그래밍|시스템통합|정보서비스|IT서비스|플랫폼|앱)/i, label:'소프트웨어·정보서비스', r:[0.10,0.08,0.08]},
  {re:/(의료|정밀|광학|시계)/,                 label:'의료·정밀·광학',       r:[0.08,0.07,0.06]},
  {re:/(기계|장비|통신)/,                      label:'기계·장비·통신',       r:[0.07,0.05,0.05]},
  {re:/(의약|제약|바이오)/,                    label:'의약품',               r:[0.06,0.06,0.06]},
  {re:/(컴퓨터|사무용)/,                       label:'컴퓨터·사무용기기',    r:[0.06,0.06,0.05]},
  {re:/(전기|반도체|전자)/,                    label:'전기·반도체·전자부품', r:[0.06,0.05,0.05]}
];
function ventureRndTarget(industry, revenue){
  const row = VENTURE_RND_TABLE.find(x=>x.re.test(String(industry||'')))
           || {label:'기타 제조업·도소매·기타', r:[0.05,0.05,0.05]};
  const band = revenue<5e9 ? 0 : revenue<1e10 ? 1 : 2;   // 50억 미만 / 50~100억 / 100억 이상
  return {label:row.label, rate:row.r[band], band};
}

function certData(){
  const co=state.company, m=coMeta(), f=F(), r=m.r;
  const sme   = co.size ? isSMECompany() : 'cond';
  const staff = labStaffNeed(m);
  const rnd4  = (Number(co.rndRatio)||0)/100*(Number(f.revenue)||0);  // 직전 4분기 연구개발비 ≈ 연매출 × 매출 대비 R&D
  const vTgt  = ventureRndTarget(co.industry, Number(f.revenue)||0);
  const early = m.yrs<3;                                             // 창업 3년 미만 — 비율 기준 미적용
  const labSpace   = !!co.lab || !!co.labSpace;
  const labEquipOk = !!co.lab || !!co.labEquip;
  const labLegalOk = !!co.lab || !!co.labLegal;
  const reqs=[
    {key:'venture', name:'벤처기업확인', org:'중기부 · 벤처기업협회',
     law:'벤처기업육성법 §2의2①, 시행령 §2의3, 확인요령(고시 제2026-68호)',
     why:'유형은 벤처투자·연구개발·혁신성장·예비벤처 4가지이고 업력 제한은 없습니다. 아래는 연구개발유형 기준이며, 벤처투자·혁신성장 유형은 정량 요건이 다릅니다.',
     items:[
       ['중소기업 기본요건', sme, co.size||'미입력'],
       ['연구조직 보유 (연구소·전담부서·창작연구소 중 1개)', !!co.lab, co.lab?'보유':'미보유'],
       ['직전 4분기 연구개발비 5천만원 이상', rnd4>=5e7, (rnd4/1e8).toFixed(2)+'억'],
       [early ? '매출 대비 연구개발비 비율 — 창업 3년 미만 미적용'
              : `매출 대비 연구개발비 비율 (${vTgt.label} ${Math.round(vTgt.rate*100)}% 이상)`,
        early ? true : (Number(co.rndRatio)||0)/100 >= vTgt.rate,
        early ? '미적용' : `${co.rndRatio}% / 기준 ${Math.round(vTgt.rate*100)}%`],
       ['성장성 평가(현장실사) 통과', 'cond', '평가 단계'],
       ['제외 업종 아님 (시행령 별표1)', 'cond', '업종 확인']
     ]},
    {key:'innobiz', name:'이노비즈 (기술혁신형)', org:'중기부 · 기보',
     law:'중소기업 기술혁신 촉진법 §15, Inno-Biz 운영규정(고시 제2026-44호)',
     why:'업력 3년 이상 + 온라인 자가진단 650점 → 기보 현장평가 700점 + 기술평가 B등급. 연구전담요원 수나 매출 대비 R&D 비율은 별도 신청 요건이 아닙니다.',
     items:[
       ['중소기업', sme, co.size||'미입력'],
       ['업력 3년 이상', m.yrs>=3, m.yrs+'년'],
       ['신용·법령 위반 제한 없음 (최근 3년 체불·산재·공정거래·보조금 포함)', 'cond', '증빙 확인'],
       ['온라인 자가진단 650점 이상', 'cond', '자가진단'],
       ['현장평가 기술혁신시스템 700점 이상', 'cond', '기보 현장평가'],
       ['기술평가등급 B 이상', 'cond', '기술평가']
     ]},
    {key:'mainbiz', name:'메인비즈 (경영혁신형)', org:'중기부 · 메인비즈협회',
     law:'중소기업 기술혁신 촉진법 §15, Main-Biz 운영규정(고시 제2026-45호)',
     why:'업력 3년 이상 + 온라인 자가진단 600점 → 현장평가 700점(1,000점 만점). 부채비율 1,000% 이상이거나 완전자본잠식이면 신청할 수 없습니다.',
     items:[
       ['중소기업', sme, co.size||'미입력'],
       ['업력 3년 이상', m.yrs>=3, m.yrs+'년'],
       ['부채비율 1,000% 미만 (직전 사업연도 말)', r.debtRatio==null?'cond':r.debtRatio<1000, pct(r.debtRatio)],
       ['완전자본잠식 아님 (자본총계 > 0)', f.equity==null?'cond':Number(f.equity)>0, f.equity==null?'—':eok(f.equity)+'억'],
       ['신용·법령 위반 제한 없음', 'cond', '증빙 확인'],
       ['온라인 자가진단 600점 이상', 'cond', '자가진단'],
       ['현장평가 700점 이상', 'cond', '현장평가']
     ]},
    {key:'lab', name:'기업부설연구소', org:'과기정통부 · KOITA',
     law:'기업부설연구소법(2026-02-01 시행) §7, 시행령 §6①, 시행규칙 §2',
     why:`연구전담요원 ${staff.need}명 이상(${staff.basis})과 독립 연구공간·전용 기자재가 인정기준입니다. 연구개발비 비율 요건은 법령에 없습니다. 50㎡ 이하 중소기업·벤처는 칸막이 구분 허용, 이동벽체(높이 2m 이상)도 조건부 인정.`,
     items:[
       [`연구전담요원 ${staff.need}명 이상 (${staff.basis})`, (Number(co.researchers)||0)>=staff.need, `${co.researchers}명 / 기준 ${staff.need}명`],
       ['독립된 연구공간 (고정 벽체·별도 출입문)', labSpace, labSpace?'확보':'미확보'],
       ['연구전용 기자재·부대시설 구비', labEquipOk, labEquipOk?'구비':'미확인'],
       ['건축물 적법 (주거용·가건물 아님)', labLegalOk, labLegalOk?'적법':'미확인'],
       ['연구 외 업무 전담 상시 종업원 별도', (Number(co.employees)||0)>0 ? ((Number(co.employees)||0)-(Number(co.researchers)||0)>0) : 'cond', `전체 ${co.employees||'—'}명 · 연구원 ${co.researchers||0}명`],
       ['연구전담요원 자격 충족 (시행규칙 §2④)', 'cond', '증빙 확인']
     ]}
  ];
  reqs.forEach(x=>{
    const pass=x.items.filter(i=>i[1]===true).length;
    const fail=x.items.filter(i=>i[1]===false).length;
    x.pass=pass; x.fail=fail; x.cond=x.items.length-pass-fail; x.total=x.items.length;
    x.rate=(pass+fail) ? pass/(pass+fail)*100 : 0;   // 판정 가능한 항목만으로 충족률 산정
    x.gap=x.items.filter(i=>i[1]===false);
    x.pending=x.items.filter(i=>i[1]==='cond');
    x.held=co[x.key];
    x.asOf=CERT_ASOF;
  });
  return reqs;
}

function succLimit(yrs){ return yrs>=30?600e8 : yrs>=20?400e8 : yrs>=10?300e8 : 0; }

/* ───────────── PDF 파서 ───────────── */
const PARSE_MAP = [
  ['revenue',['매출액','영업수익','수익(매출액)','매출']],
  ['opIncome',['영업이익','영업손실']],
  ['netIncome',['당기순이익','당기순손익','분기순이익']],
  ['assets',['자산총계','자산 총계']],
  ['liabilities',['부채총계','부채 총계']],
  ['equity',['자본총계','자본 총계']],
  ['curAssets',['유동자산']],
  ['curLiab',['유동부채']],
  ['cash',['현금및현금성자산','현금성자산']],
  ['shortDebt',['단기차입금','유동성장기부채']],
  ['longDebt',['장기차입금','사채']],
  ['interest',['이자비용','금융비용']],
  ['receivable',['매출채권','외상매출금']],
  ['inventory',['재고자산']],
  ['depreciation',['감가상각비','감가상각']]
];

/* ── OCR·스캔본 대응 텍스트 정규화 ─────────────────────────────
   Tesseract 결과는 한글 자간이 벌어지고(매 출 액), 숫자에 공백·전각문자가 섞인다. */
const ocrClean = s => String(s==null?'':s)
  .replace(/[０-９]/g, c => String.fromCharCode(c.charCodeAt(0)-0xFEE0))
  .replace(/[，､]/g, ',').replace(/[．]/g, '.')
  .replace(/（/g,'(').replace(/）/g,')')
  .replace(/[\u00a0\u2000-\u200b\u3000]/g,' ')
  .replace(/[ⓘ]/g,'').replace(/\(\*\)/g,'')
  .replace(/[|｜]/g,' ');

/* 쉼표 주위에 벌어진 자간을 되붙인다: `1 28 , 000` → `128,000` */
const joinDigitGaps = s => String(s)
  .replace(/(\d)\s*,\s*(?=\d{3}(?!\d))/g, '$1,');

const escRe = s => String(s).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
/* 라벨을 자간 공백에 견디게: `매출액` → `매\s*출\s*액` */
/* OCR 혼동 문자: 총↔종 (Tesseract가 자산총계를 자산종계로 읽는 사례) */
const OCR_CONFUSE = { '총':'[총종]' };
const looseLabel = label => String(label).split('').map(ch=>
  ch===' ' ? '\\s*' : (OCR_CONFUSE[ch] || escRe(ch))).join('\\s*');

/* 숫자 토큰: 괄호 음수·쉼표·소수 허용 */
function numTokens(s){
  const out=[];
  String(s).replace(/(\(\s*-?[\d,]+(?:\.\d+)?\s*\)|-?\d[\d,]*(?:\.\d+)?)/g,(m)=>{ out.push(m); return m; });
  return out.map(t=>{
    let neg=t.trim().startsWith('(');
    let v=t.replace(/[(),]/g,'').trim();
    let n=Number(v); if(!isNaN(n)&&neg) n=-n;
    return n;
  }).filter(v=>!isNaN(v));
}

/* ── 크레탑 '기업 종합 보고서' 원본 PDF 전용 파서 ────────────────
   크레탑은 요약재무(백만원)·상세재무(천원) 두 벌을 싣는다. 라벨 주변의 단위 표기를 먼저 읽고,
   표기가 없을 때만 금액 자릿수로 추정한다. 요약(백만원) 라인을 우선 채택한다. */
/* ── PDF 텍스트 정규화 ──────────────────────────────────────────
   pdf.js는 한국어·숫자를 글자 단위로 쪼개 '자 산 총 계   5 , 4 8 1' 처럼 추출한다.
   (pypdf는 정상) → 흩어짐을 감지해 글자 간 공백만 제거하고 열 구분은 유지한다. */
function normalizeReportText(raw){
  if(raw==null) return '';
  const t = String(raw).replace(/\u00a0/g,' ').replace(/\r/g,'');
  const sample = t.slice(0, 5000);
  const tk = sample.split(/\s+/).filter(Boolean);
  const single = tk.filter(x=>x.length===1).length;
  const letterSpaced = tk.length > 25 && (single/tk.length) > 0.5;
  if(!letterSpaced) return t;            // pypdf·직접입력 등 정상 텍스트는 손대지 않는다
  return t.split('\n').map(line=>{
    const cells = line.split(/[ \t]{2,}/).map(c=>c.replace(/\s+/g,'')).filter(c=>c.length);
    return cells.join(' ');
  }).join('\n');
}

/* 1차: 업스트림 로직 그대로 → 계정이 적게 잡히면 pdf.js 자간 흩어짐으로 보고 재시도 */
function parseCRET(text0){
  const a = parseCRETRun(text0);
  if(a && a.count >= 8) return a;
  const b = parseCRETRun(normalizeReportText(text0));
  if(!a) return b;
  if(!b) return a;
  return (b.count > a.count) ? b : a;
}

function parseFinancialText(text0){
  const a = parseFinancialRun(text0);
  if(a && a.count >= 8) return a;
  const b = parseFinancialRun(normalizeReportText(text0));
  if(!a) return b;
  if(!b) return a;
  return (b.count > a.count) ? b : a;
}

function parseCRETRun(text0){
  const text = ocrClean(text0);
  const isCRET = /기\s*업\s*종\s*합\s*보\s*고\s*서|KOREA\s*RATING|MY\s*재\s*무\s*Data|요\s*약\s*재\s*무\s*상\s*태\s*표/.test(text);
  if(!isCRET) return null;
  const lines = text.split(/\n/).map(l => joinDigitGaps(l).replace(/\s+/g,' ').trim());
  const unitNear = i => {                       // 가까운 위쪽 라벨의 단위 표기
    for(let k=i;k>=Math.max(0,i-12);k--){
      const l = lines[k]; if(!l) continue;
      const bm = l.search(/백\s*만\s*원/), ch = l.search(/천\s*원/);
      if(bm>=0 || ch>=0) return (ch>=0 && (bm<0 || ch<bm)) ? 1e3 : 1e6;
    }
    return null;
  };
  const cand = (label, n) => {
    const R = new RegExp('^(?:[0-9]{1,2}[.)]\\s*)?'+looseLabel(label)+'\\s*[^0-9\\-(]*((?:[-(]?[\\d,]+[)]?)(?:\\s+[-(]?[\\d,]+[)]?)*)\\s*[^0-9]*$');
    const hits = [];
    lines.forEach((l,i)=>{
      const m = l.match(R); if(!m) return;
      const v = numTokens(m[1]); if(v.length < n) return;
      const use = v.slice(0, n);                       // 좌→우 열 순서: 당기 먼저
      const mag = Math.max(...use.map(Math.abs));
      const unit = unitNear(i) || (mag >= 50000 ? 1e3 : 1e6);
      hits.push({v:use, unit, i});
    });
    if(!hits.length) return null;
    const bak = hits.filter(h=>h.unit===1e6);
    const h = (bak.length?bak:hits)[0];
    return {v:h.v, mul:h.unit};
  };
  const found = [];
  const put = (k,label,n) => {
    const c = cand(label, n); if(!c) return;
    const arr = c.v.map(x=>x*c.mul);
    state.fin[k] = arr[0];
    if(k==='revenue' && arr.length>1) state.fin.revenuePrev = arr[1];
    if(k==='opIncome' && arr.length>1) state.fin.opIncomePrev = arr[1];
    found.push(k);
  };
  put('revenue','매출액',2); put('opIncome','영업이익',2); put('netIncome','당기순이익',1);
  put('assets','자산총계',1); put('liabilities','부채총계',1); put('equity','자본총계',1);
  put('curAssets','유동자산',1); put('curLiab','유동부채',1);
  put('cash','현금 및 현금성자산',1); put('shortDebt','단기차입금',1); put('longDebt','장기차입금',1);
  put('interest','이자비용',1); put('receivable','매출채권',1); put('inventory','재고자산',1);
  put('depreciation','감가상각비',1);
  // 기업 기본정보
  const one = (re) => { const m = text.match(re); return m ? m[1].trim() : null; };
  const nm = one(/(?:기\s*업\s*명\s*)(\(주\)[^\n]{1,30}|[가-힣A-Za-z0-9&·()]{2,30}(?:주식회사|㈜))/);
  if(nm) state.company.name = nm.replace(/\s{2,}/g,' ').trim();
  const emp = one(/종\s*업\s*원\s*수\s*([\d,]+)\s*명/); if(emp) state.company.employees = Number(emp.replace(/,/g,''));
  const fndM = text.match(/설\s*립\s*년\s*월\s*(\d{4})\s*[-.년\/]\s*(\d{1,2})/);
  if(fndM) state.company.founded = fndM[1]+'-'+String(fndM[2]).padStart(2,'0');
  // 자본금 — 백만원/천원 단위를 구분해 곱한다 (표기 없으면 자릿수로 추정)
  const capM = text.match(/자\s*본\s*금\s*[:：]?\s*([\d,]{3,})\s*(백\s*만\s*원|천\s*원)?/);
  if(capM){
    const cv = Number(capM[1].replace(/,/g,''));
    const cu = capM[2] ? (/천/.test(capM[2]) ? 1e3 : 1e6) : (cv>=100000 ? 1e3 : 1e6);
    if(cv>0) state.company.capital = cv*cu;
  }
  // 업종 — 분류 코드는 버리고 실제 업종명만 (제조 하드코딩 없음)
  const flatText = text.replace(/[ \t]{2,}/g,' ');   // 표 서식의 큰 공백 정리
  const indM = flatText.match(/표\s*준\s*산\s*업\s*분\s*류[^\n]{0,40}\(\s*[A-Z]?\d+\s*\)\s*([^\n]{2,40})/)
            || text.match(/(?:^|\n)\s*업\s*종\s*[:：]\s*([^\n]{2,30})/);
  if(indM){ const v = indM[1].replace(/[,;]/g,' ').replace(/\s+/g,' ').trim(); if(v.length>=2) state.company.industry = v; }
  const pat = one(/특\s*허\s*([\d,]+)\s*건/); if(pat) state.company.patents = Number(pat.replace(/,/g,''));
  // 대표 지분율 — 특정인 하드코딩 없이 관계 표기(대표이사·최대주주·주요주주)로 찾는다
  const ownPct = ownerPctFromText(lines);
  if(ownPct!=null) state.company.repOwn = ownPct;
  if(/메인비즈\s*인증/.test(text)) state.company.mainbiz = true;
  if(/이노비즈[\s\S]{0,12}미인증/.test(text)) state.company.innobiz = false;
  if(/부설연구소[\s\S]{0,12}미인증/.test(text)) state.company.lab = false;
  if(/국내매출/.test(text) && !/수출/.test(text)) state.company.export = false;
  state.fin.creditGrade = (text.match(/현금흐름등급\s*CR\d/)||[])[0] ? (text.match(/현금흐름등급\s*(CR\d)/)[1]) : state.fin.creditGrade;
  const log = `<div style="margin-top:10px" class="pill-row">${PARSE_MAP.map(([k])=>`<span class="chip ${found.includes(k)?'ok':'neu'}">${FIN_LABEL[k]}</span>`).join('')}</div>
    <div class="rp-small" style="margin-top:6px">크레탑 기업종합보고서 서식 감지 · ${found.length}개 계정 추출</div>`;
  return {count: found.length, log, cret:true};
}

/* 주주현황에서 대표자 지분율을 찾는다. 같은 줄 → 다음 2줄까지 퍼센트를 찾는다. */
function ownerPctFromText(lines){
  const pctOf = s => {
    const line = String(s);
    const m = line.match(/(\d{1,3})\s*(?:[.·]\s*(\d{1,2}))?\s*%/);
    if(m) return Number(((m[2] ? m[1]+'.'+m[2] : m[1])));
    // % 표기가 빠진 표: 주식수 뒤의 소수 지분율 (예: 58,400 58.4)
    const ml = line.match(/(?:^|[\s,])(\d{1,3}\.\d{1,2})(?=$|[\s%])/);
    if(ml) return Number(ml[1]);
    return null;
  };
  const ok = v => v>0 && v<=100 ? v : null;
  const groups = [[/대\s*표\s*이\s*사/], [/최\s*대\s*주\s*주/], [/주\s*요\s*주\s*주/]];
  for(const [re] of groups){
    for(let i=0;i<lines.length;i++){
      if(!re.test(lines[i])) continue;
      let v = ok(pctOf(lines[i]));
      if(v==null){ for(let k=1;k<=2;k++){ const l2=lines[i+k]; if(!l2) break; v=ok(pctOf(l2)); if(v!=null) break; } }
      if(v!=null) return v;
    }
  }
  return null;
}

/* ═══════════════════════════════════════════════════════════════
 *  일반 가결산 재무제표 파서
 *  크레탑 리포트가 아닌 기업 자체 작성 가결산서·표준재무상태표·
 *  표준손익계산서·시산표(텍스트 PDF / 스캔 OCR 모두)에서 계정을 읽는다.
 *  · 단위(원/천원/백만원/억원)를 먼저 판별하고 없을 때만 자릿수로 추정한다.
 *  · 당기/전기 두 열을 읽고, 열 순서가 뒤집힌 서식도 헤더로 판별한다.
 *  · 총계가 빠졌으면 구성항목으로 역산하고, 역산 사실을 화면에 남긴다.
 * ═══════════════════════════════════════════════════════════════ */
const UNIT_MUL = {'원':1,'천원':1e3,'백만원':1e6,'억원':1e8};

/* 계정명 → state 키. 키가 긴/정확한 이름을 앞에 둔다. */
const STMT_MAP = [
  ['assets',['자산총계','자산 총계','자산합계']],
  ['liabilities',['부채총계','부채 총계','부채합계']],
  ['equity',['자본총계','자본 총계','자본합계']],
  ['curAssets',['유동자산']],
  ['nonCurAssets',['비유동자산']],
  ['curLiab',['유동부채']],
  ['nonCurLiab',['비유동부채']],
  ['cash',['현금및현금성자산','현금 및 현금성자산','현금성자산','현금및예금','현금예금']],
  ['receivable',['매출채권','외상매출금','매출채권및기타채권']],
  ['inventory',['재고자산']],
  ['shortDebt',['단기차입금','유동성장기부채','유동성 장기부채','단기사채']],
  ['longDebt',['장기차입금','사채','장기사채']],
  ['capital',['자본금','납입자본금']],
  ['retainedEarnings',['이익잉여금','미처분이익잉여금','결손금','미처리결손금']],
  ['revenue',['매출액','영업수익','매출수익','수익(매출액)']],
  ['cogs',['매출원가','상품매출원가','제품매출원가','공사원가']],
  ['grossProfit',['매출총이익','매출총손실']],
  ['sga',['판매비와관리비','판매비와 관리비','판관비']],
  ['opIncome',['영업이익','영업손실']],
  ['nonOpIncome',['영업외수익','영업외수익 계']],
  ['interestIncome',['이자수익']],
  ['nonOpExpense',['영업외비용','영업외비용 계']],
  ['interest',['이자비용']],
  ['pretax',['법인세차감전순이익','법인세비용차감전순이익','법인세차감전이익','경상이익','법인세차감전순손익']],
  ['taxExpense',['법인세비용','법인세등','법인세']],
  ['netIncome',['당기순이익','당기순손익','분기순이익','총포괄손익','당기순이익(손실)']],
  ['depreciation',['감가상각비','감가상각비와무형자산상각비','유형자산감가상각비']]
];

const STMT_LABEL = {assets:'자산총계',liabilities:'부채총계',equity:'자본총계',curAssets:'유동자산',nonCurAssets:'비유동자산',
  curLiab:'유동부채',nonCurLiab:'비유동부채',cash:'현금성자산',receivable:'매출채권',inventory:'재고자산',
  shortDebt:'단기차입금',longDebt:'장기차입금',capital:'자본금',retainedEarnings:'이익잉여금',
  revenue:'매출액',cogs:'매출원가',grossProfit:'매출총이익',sga:'판매비와관리비',opIncome:'영업이익',
  nonOpIncome:'영업외수익',interestIncome:'이자수익',nonOpExpense:'영업외비용',interest:'이자비용',
  pretax:'법인세차감전순이익',taxExpense:'법인세비용',netIncome:'당기순이익',depreciation:'감가상각비'};

const STMT_FORM_LABEL = {
  gajgyeolsan:'일반 가결산 재무제표 (가결산서)',
  statement:'일반 재무제표 (재무상태표 · 손익계산서)',
  trial:'일반 시산표 (합계잔액시산표)',
  generic:'일반 재무 텍스트'
};

function stmtForm(text){
  const t = String(text||'');
  if(/가\s*결\s*산/.test(t)) return 'gajgyeolsan';
  if(/시\s*산\s*표|합\s*계\s*잔\s*액|차\s*변\s*잔\s*액/.test(t)) return 'trial';
  if(/재\s*무\s*상\s*태\s*표|손\s*익\s*계\s*산\s*서|포\s*괄\s*손\s*익/.test(t)) return 'statement';
  return 'generic';
}

function detectUnitInfo(text){
  const flat = String(text==null?'':text).replace(/[()（）\[\]]/g,' ').replace(/\s/g,'');
  const mUnit = flat.match(/단위[:：]?(억원|백만원|천원|원)/);
  if(mUnit) return {mul:UNIT_MUL[mUnit[1]], label:mUnit[1], inferred:false};
  const mAny = flat.match(/(억원|백만원|천원)(?:단위)?/);
  if(mAny) return {mul:UNIT_MUL[mAny[1]], label:mAny[1], inferred:false};
  return null;
}

/* 자간이 벌어진 숫자를 되붙인다: '5 , 4 8 1' → '5,481' */
function mergeDigitGaps(s){
  let cur = String(s==null?'':s), prev = null, guard = 0;
  while(cur !== prev && guard++ < 8){
    prev = cur;
    cur = cur.replace(/(\d)\s+(?=[\d,])/g,'$1').replace(/(,)\s+(?=\d)/g,'$1');
  }
  return cur;
}

/* 한 라인의 금액 열을 읽는다. 열 구분(2칸 이상 공백)을 살리고, 붙어버린 숫자는 원문 토큰으로 되돌린다. */
function parseAmounts(rest){
  const raw = String(rest==null?'':rest);
  const one = c => {
    const merged = mergeDigitGaps(c);
    if(/,\d{4,}/.test(merged) || /\d{4,}\d{6,}/.test(merged)) return numTokens(c);
    return numTokens(merged);
  };
  const cells = raw.split(/[ \t]{2,}|\t/).map(s=>s.trim()).filter(Boolean);
  let out = [];
  if(cells.length >= 2) cells.forEach(c=>{ out.push(...one(c)); });
  else out = one(raw);
  /* 계정 앞 각주 번호(3, (2) 등) 제거 */
  out = out.filter(v=>isFinite(v));
  while(out.length>2 && Math.abs(out[0])<100 && Math.abs(out[1])>=Math.max(10,Math.abs(out[0])*5)) out.shift();
  return out;
}

/* 라벨이 라인 선두에 오고 금액이 뒤따르는 행을 찾는다. 다음 줄에 금액만 있는 서식도 인정. */
function stmtFindRow(lines, keys){
  for(const key of keys){
    const re = new RegExp('^(?:[\\d]{1,2}[.)]\\s*)?(?:[■□◦·∙•▸▶-]\\s*)?' + looseLabel(key) + '\\s*[:：]?(.*)$');
    for(let i=0;i<lines.length;i++){
      const line = lines[i];
      if(!line || line.length < key.replace(/\s/g,'').length) continue;
      const m = line.match(re);
      if(!m) continue;
      if(/^[가-힣]/.test(m[1].trim())) continue;      // '매출액' vs '매출액증가율' 같은 더 긴 계정 배제
      let vals = parseAmounts(m[1]);
      if(!vals.length){
        const nxt = lines[i+1];
        if(nxt && /^[-\d,.()\s]+$/.test(nxt.trim())) vals = parseAmounts(nxt);
      }
      if(!vals.length) continue;
      return {key, vals, lineNo:i, srcLine:line};
    }
  }
  return null;
}

/* 당기/전기 열 순서. 헤더에 '당기'보다 '전기'가 먼저면 뒤집힌 서식. */
function stmtColOrder(lines){
  for(let i=0;i<Math.min(lines.length,80);i++){
    const c = String(lines[i]||'').replace(/\s/g,'');
    const a = c.indexOf('당기'), b = c.indexOf('전기');
    if(a>=0 && b>=0) return b<a ? 'prev-first' : 'cur-first';
    const yrs = c.match(/20\d{2}/g)||[];
    if(yrs.length>=2 && /재무상태표|손익계산서|기말|기초|당기|전기/.test(c)){
      const y1 = Number(yrs[0]), y2 = Number(yrs[1]);
      if(y1 !== y2) return y1 < y2 ? 'prev-first' : 'cur-first';
    }
  }
  return 'cur-first';
}

/* 파싱만 한다(상태 변경 없음). applyStatement()가 state에 반영한다. */
function parseStatementRun(text0){
  const text = ocrClean(text0);
  const lines = text.split(/\n/).map(l=>joinDigitGaps(l).trim()).filter(Boolean);
  const form = stmtForm(text);
  const order = stmtColOrder(lines);
  const unitInfo = detectUnitInfo(text);
  const rows = [];
  const seen = new Set();
  STMT_MAP.forEach(([k, keys])=>{
    if(seen.has(k)) return;
    const hit = stmtFindRow(lines, keys);
    if(!hit) return;
    seen.add(k);
    let cur = hit.vals[0], prev = (hit.vals.length>1) ? hit.vals[1] : null;
    if(order==='prev-first' && hit.vals.length>1){ cur = hit.vals[1]; prev = hit.vals[0]; }
    if(/결손금/.test(hit.key)){ cur = -Math.abs(cur); if(prev!=null) prev = -Math.abs(prev); }
    rows.push({k, key:hit.key, cur, prev, lineNo:hit.lineNo});
  });
  const mag = rows.reduce((m,r)=>Math.max(m, Math.abs(r.cur)||0), 0);
  const unit = unitInfo || {
    mul: mag>=1e7 ? 1 : mag>=1e5 ? 1e3 : 1e6,
    label: mag>=1e7 ? '원' : mag>=1e5 ? '천원' : '백만원', inferred:true
  };
  /* 결산기준일 */
  let closingDate = '';
  const dm = text.replace(/\s/g,'').match(/(20\d{2})[.\-/년](\d{1,2})[.\-/월](\d{1,2})/);
  if(dm) closingDate = dm[1]+'-'+String(dm[2]).padStart(2,'0')+'-'+String(dm[3]).padStart(2,'0');
  /* 문서상 기업명·대표자 */
  let companyName = '';
  const nm = text.match(/(\(주\)\s*[가-힣A-Za-z0-9&·]{2,20}|[가-힣A-Za-z0-9&·]{2,20}\s*주식회사)/);
  if(nm) companyName = nm[0].replace(/\s+/g,' ').trim();
  let repName = '';
  const rm = text.match(/대\s*표\s*(?:이\s*사)?\s*[:：]?\s*([가-힣]{2,4})/);
  if(rm) repName = rm[1];
  return {form, formLabel:STMT_FORM_LABEL[form]||STMT_FORM_LABEL.generic, unit, order, rows, closingDate, companyName, repName};
}

/* 파싱 결과를 state.fin / state.company.capital 에 반영하고, 역산한 값을 기록한다.
   재무상태표·손익계산서를 따로 올려도 서로 지우지 않도록 '계정군(family)' 단위로만 교체한다. */
const BS_FAMILY = ['assets','liabilities','equity','curAssets','curLiab','nonCurAssets','nonCurLiab',
  'cash','receivable','inventory','shortDebt','longDebt','retainedEarnings'];
const IS_FAMILY = ['revenue','revenuePrev','opIncome','opIncomePrev','netIncome','cogs','grossProfit','sga',
  'nonOpIncome','nonOpExpense','interest','interestIncome','pretax','taxExpense','depreciation'];

function applyStatement(p){
  const f = state.fin, mul = p.unit.mul;
  const keys = p.rows.map(r=>r.k);
  const nameChanged = !!(p.companyName && p.companyName !== state.company.name);
  const isBS = BS_FAMILY.filter(k=>keys.includes(k)).length >= 2;
  const isIS = IS_FAMILY.filter(k=>keys.includes(k)).length >= 2;
  if(isBS) BS_FAMILY.forEach(k=>{ f[k] = null; });
  if(isIS) IS_FAMILY.forEach(k=>{ f[k] = null; });
  const fields = [];
  p.rows.forEach(r=>{
    const val = r.cur * mul, prev = (r.prev==null ? null : r.prev * mul);
    if(r.k==='capital'){
      state.company.capital = val;
    } else {
      f[r.k] = val;
      if(r.k==='revenue' && prev!=null) f.revenuePrev = prev;
      if(r.k==='opIncome' && prev!=null) f.opIncomePrev = prev;
    }
    fields.push({k:r.k, label:STMT_LABEL[r.k]||r.k, value:val, prev, line:r.key});
  });
  const derived = [];
  const setIf = (k, v, how) => {
    if(f[k]!=null || v==null || !isFinite(v)) return;
    f[k] = v;
    derived.push({k, label:STMT_LABEL[k]||k, value:v, how});
  };
  /* 소계 → 총계 */
  if(f.assets==null && f.curAssets!=null && f.nonCurAssets!=null)
    setIf('assets', f.curAssets + f.nonCurAssets, '유동자산 + 비유동자산');
  if(f.liabilities==null && f.curLiab!=null && f.nonCurLiab!=null)
    setIf('liabilities', f.curLiab + f.nonCurLiab, '유동부채 + 비유동부채');
  /* 손익 단계 역산 */
  if(f.revenue!=null && f.cogs==null && f.grossProfit!=null) f.cogs = f.revenue - f.grossProfit;
  if(f.revenue!=null && f.cogs!=null && f.grossProfit==null) f.grossProfit = f.revenue - f.cogs;
  if(f.revenue!=null && f.cogs!=null && f.opIncome==null)
    setIf('opIncome', f.revenue - f.cogs - (f.sga||0), '매출액 − 매출원가 − 판관비');
  const nonOpIn = f.nonOpIncome!=null ? f.nonOpIncome : (f.interestIncome||0);
  const nonOpOut = f.nonOpExpense!=null ? f.nonOpExpense : (f.interest||0);
  if(f.opIncome!=null && f.pretax==null && (f.nonOpIncome!=null || f.nonOpExpense!=null || f.interestIncome!=null || f.interest!=null))
    setIf('pretax', f.opIncome + nonOpIn - nonOpOut, '영업이익 + 영업외수익 − 영업외비용');
  if(f.pretax!=null && f.netIncome==null)
    setIf('netIncome', f.pretax - (f.taxExpense||0), '법인세차감전순이익 − 법인세비용');
  if(f.equity==null && f.assets!=null && f.liabilities!=null)
    setIf('equity', f.assets - f.liabilities, '자산총계 − 부채총계');
  if(f.liabilities==null && f.assets!=null && f.equity!=null)
    setIf('liabilities', f.assets - f.equity, '자산총계 − 자본총계');
  if(f.assets==null && f.liabilities!=null && f.equity!=null)
    setIf('assets', f.liabilities + f.equity, '부채총계 + 자본총계');
  if(p.closingDate){
    f.closingDate = p.closingDate;
    state.company.taxYear = p.closingDate.slice(0,4);
  }
  if(p.companyName) state.company.name = p.companyName;
  if(p.repName && !state.company.repName) state.company.repName = p.repName;
  /* 다른 기업 문서를 올리면 이전 기업의 개요·인증·세무 가정값이 섮이지 않도록 비운다 */
  let profileReset = false;
  if(nameChanged){
    Object.assign(state.company, {
      industry:'', upjong:'', founded:'', employees:0, size:'소기업', repOwn:0, relatedOwn:0,
      patents:0, researchers:0, rndRatio:0, export:false,
      venture:false, innobiz:false, mainbiz:false, lab:false,
      labSpace:false, labEquip:false, labLegal:false
    });
    Object.assign(state.extra, {
      loanToRep:0, borrowedShares:0, dividendPool:0, taxAmt:0, successionYears:0,
      welfareFund:'미확인', pension:'미확인'
    });
    profileReset = true;
  }
  /* 재무상태표 균형 점검 — 이번 파싱에서 세 값이 모두 나온 경우만 */
  const fromThis = new Set(fields.map(x=>x.k).concat(derived.map(x=>x.k)));
  let balance = null;
  if(fromThis.has('assets') && fromThis.has('liabilities') && fromThis.has('equity') &&
     f.assets!=null && f.liabilities!=null && f.equity!=null){
    const diff = f.assets - (f.liabilities + f.equity);
    const base = Math.max(Math.abs(f.assets), 1);
    balance = {diff, rate: diff/base*100, ok: Math.abs(diff/base) <= 0.005};
  }
  const count = fields.length;
  const chips = fields.map(x=>`<span class="chip ok">${x.label}</span>`).join('')
    + derived.map(x=>`<span class="chip gold">${x.label} <b style="font-weight:600">역산</b></span>`).join('')
    + STMT_MAP.filter(([k])=>!fields.some(x=>x.k===k)).slice(0,8)
        .map(([k])=>`<span class="chip neu">${STMT_LABEL[k]||k}</span>`).join('');
  const log = `<div style="margin-top:10px" class="pill-row">${chips}</div>
    <div class="rp-small" style="margin-top:6px">${p.formLabel} 서식 감지 · ${count}개 계정 추출 · 단위 ${p.unit.label}${p.unit.inferred?' (자릿수로 추정)':''}${p.companyName?' · '+esc(p.companyName):''}</div>
    ${profileReset?`<div class="chip warn" style="margin-top:6px">기업명이 바뀌어 업종·설립·인원·인증·세무 가정값을 비웠습니다 — 「직접 입력」에서 채우세요</div>`:''}`;
  return {count, log, kind:'statement', form:p.form, formLabel:p.formLabel,
    unit:p.unit, fields, derived, balance, order:p.order};
}

function parseFinancialRun(text0){
  const text = ocrClean(text0);
  const cr = parseCRET(text);
  if(cr && cr.count >= 8) return cr;                 // 크레탑 서식 — 기존 경로
  const st = parseStatementRun(text);
  const enough = st.rows.length >= 3 || (st.rows.length > 0 && st.form !== 'generic');
  if(enough){
    if(cr && cr.count > st.rows.length) return cr;   // 부분 인식 크레탑 결과 우선
    return applyStatement(st);
  }
  if(cr) return cr;
  const nameMatch = text.match(/([가-힣A-Za-z0-9()&·\s]{2,30}(?:주식회사|\(주\)|㈜))/);
  if(nameMatch){ const nm=nameMatch[1].trim(); if(nm.length>=3 && nm.length<40){ state.company.name=nm; } }
  return {count:0, log:'<div class="rp-small" style="margin-top:6px">재무 계정을 찾지 못했습니다 — 텍스트 붙여넣기 또는 직접 입력을 사용하세요.</div>'};
}

const FIN_LABEL={revenue:'매출액',opIncome:'영업이익',netIncome:'순이익',assets:'자산',liabilities:'부채',equity:'자본',curAssets:'유동자산',curLiab:'유동부채',cash:'현금',shortDebt:'단기차입',longDebt:'장기차입',interest:'이자비용',receivable:'매출채권',inventory:'재고',depreciation:'감가상각',debtRatio:'부채비율',curRatio:'유동비율',icr:'이자보상',opMargin:'영업이익률',roe:'ROE',borrowDep:'차입의존',growth:'성장률',dso:'회수일'};

const FIN_FIELDS = [
  ['revenue','매출액','백만원'],['revenuePrev','전기 매출액','백만원'],
  ['opIncome','영업이익','백만원'],['opIncomePrev','전기 영업이익','백만원'],
  ['netIncome','당기순이익','백만원'],
  ['assets','자산총계','백만원'],['liabilities','부채총계','백만원'],['equity','자본총계','백만원'],
  ['curAssets','유동자산','백만원'],['curLiab','유동부채','백만원'],
  ['cash','현금성자산','백만원'],['shortDebt','단기차입금','백만원'],['longDebt','장기차입금','백만원'],
  ['interest','이자비용','백만원'],['receivable','매출채권','백만원'],['inventory','재고자산','백만원'],
  ['depreciation','감가상각비','백만원']
];

/* window 노출 (콘솔 디버깅용) */
window.CT_ENGINE = { state, STATE_INIT, finCalc, finScore, creditEstimate, compute, certData, PF_LIST, parseCRET, parseFinancialText,
  CERT_ASOF, isSMECompany, labStaffNeed, ventureRndTarget, succLimit,
  parseStatementRun, applyStatement, detectUnitInfo, stmtForm, stmtColOrder, STMT_MAP, STMT_LABEL,
  corpTax, corpTaxYear, CTAX_2025, CTAX_2026, dividendTax, dividendNet, dividendIsComprehensive, incTaxTotal, incomeTax, giftTaxOf, FIN_INCOME_LIMIT, CTAX, normalizeReportText };
