#!/usr/bin/env python3
"""입력 탭 2×2 검증 — 로컬/라이브 공용.

사용:
  python3 scripts/verify_tabs2x2.py local         # 로컬 서버(http://127.0.0.1:8765/diagnose/)
  python3 scripts/verify_tabs2x2.py live          # 라이브(게이트 통과 필요)

측정 항목
  · 문서 가로 넘침 (scrollWidth ≤ viewport)
  · 탭 바 자체의 가로 스크롤 (tabs.scrollWidth vs clientWidth)
  · 탭 4개 각각의 크기(높이 44px 이상, 균등 폭) 및 화면 안 포함 여부
  · 4개 탭 클릭 → 해당 pane 표시 여부
  · 활성 탭 시각 구분(배경색)
  · 결과 탭(.result-tabs) 은 손대지 않았는지: 데스크톱/모바일 모두 flex 유지
"""
import json
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "shots")
GATE_PW = os.environ.get("DIAG_GATE_PW", "")

MEASURE = r"""
() => {
  const out = {};
  const tabs = document.querySelector('#screen-input .tabs');
  const btns = [...document.querySelectorAll('#screen-input .tab')];
  const de = document.documentElement;
  out.docScrollWidth = de.scrollWidth;
  out.innerWidth = window.innerWidth;
  out.tabsRect = tabs.getBoundingClientRect().toJSON();
  out.tabsScrollWidth = tabs.scrollWidth;
  out.tabsClientWidth = tabs.clientWidth;
  out.tabsDisplay = getComputedStyle(tabs).display;
  out.tabsOverflowX = getComputedStyle(tabs).overflowX;
  out.tabsGap = getComputedStyle(tabs).gap;
  out.tabs = btns.map(b => {
    const r = b.getBoundingClientRect();
    const cs = getComputedStyle(b);
    return {
      tab: b.dataset.tab,
      label: b.textContent.trim(),
      ariaLabel: b.getAttribute('aria-label'),
      title: b.getAttribute('title'),
      ariaSelected: b.getAttribute('aria-selected'),
      on: b.classList.contains('is-on'),
      x: Math.round(r.x), right: Math.round(r.right), y: Math.round(r.y), bottom: Math.round(r.bottom),
      w: Math.round(r.width), h: Math.round(r.height),
      bg: cs.backgroundColor, color: cs.color,
      insideViewport: r.left >= -0.5 && r.right <= window.innerWidth + 0.5
    };
  });
  // 행 배치 확인
  out.rows = [...new Set(out.tabs.map(t => t.y))];
  const rt = document.querySelector('.result-tabs');
  out.resultTabsDisplay = rt ? getComputedStyle(rt).display : null;
  out.resultTabsOverflow = rt ? getComputedStyle(rt).overflowX : null;
  return out;
}
"""

REPAINT = """() => { const t = document.querySelector('#screen-input .tabs');
  t.style.transform = 'translateZ(0)'; t.style.opacity = '0.999'; }"""

CLICK_JS = r"""
(tab) => {
  const b = document.querySelector('#screen-input .tab[data-tab="' + tab + '"]');
  b.click();
  const panes = [...document.querySelectorAll('#screen-input .pane')];
  const shown = panes.filter(p => getComputedStyle(p).display !== 'none').map(p => p.dataset.pane);
  const on = [...document.querySelectorAll('#screen-input .tab')].filter(x => x.classList.contains('is-on')).map(x => x.dataset.tab);
  return { shown, on, heading: (document.querySelector('#screen-input .pane.is-on h2') || {}).textContent };
}
"""


def gate_pass(page):
    if not GATE_PW:
        return "no-pw"
    if page.query_selector("#gatePw"):
        page.fill("#gatePw", GATE_PW)
        page.click("#gateBtn")
        page.wait_for_timeout(900)
    still = page.query_selector("#gatePw")
    return "locked" if still else "unlocked"


def run(url, label, sizes=(390, 768, 1440), shots_prefix=None, shoot=True):
    results = {}
    with sync_playwright() as p:
        browser = p.chromium.launch()
        for w in sizes:
            ctx = browser.new_context(viewport={"width": w, "height": 900}, device_scale_factor=2 if w == 390 else 1)
            page = ctx.new_page()
            errs = []
            page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
            page.goto(url, wait_until="load")
            gate = gate_pass(page)
            page.wait_for_timeout(500)
            page.mouse.move(1, 1)   # 게이트 버튼 클릭 위치의 hover 잔상 제거
            page.wait_for_timeout(120)
            m = page.evaluate(MEASURE)
            m["gate"] = gate
            m["consoleErrors"] = errs
            # 4탭 클릭 검증
            clicks = {}
            for t in ["direct", "biz", "fin", "cretop"]:
                clicks[t] = page.evaluate(CLICK_JS, t)
                page.wait_for_timeout(300)   # 배경색 전환(.16s)이 끝난 뒤 촬영
                page.evaluate(REPAINT)       # 헤드리스 합성 레이어 잔상 제거
                page.wait_for_timeout(120)
                if shoot:
                    page.screenshot(path=os.path.join(SHOTS, f"{shots_prefix}-{w}-on-{t}.png"), full_page=False)
            page.evaluate(CLICK_JS, "direct")
            m["clicks"] = clicks
            page.evaluate(REPAINT)
            page.wait_for_timeout(150)
            if shoot:
                page.screenshot(path=os.path.join(SHOTS, f"{shots_prefix}-{w}-default.png"), full_page=False)
            results[str(w)] = m
            ctx.close()
        browser.close()
    return results


def summarize(res):
    lines = []
    for w, m in res.items():
        t = m["tabs"]
        hs = [x["h"] for x in t]
        ws = [x["w"] for x in t]
        lines.append(
            f"[{w}px] gate={m['gate']} docScrollWidth={m['docScrollWidth']} (viewport {m['innerWidth']}) "
            f"tabs={m['tabsDisplay']} overflowX={m['tabsOverflowX']} gap={m['tabsGap']} "
            f"tabsScroll={m['tabsScrollWidth']}/{m['tabsClientWidth']} rows={m['rows']} "
            f"heights={hs} widths={ws} inside={[x['insideViewport'] for x in t]} "
            f"resultTabs={m['resultTabsDisplay']}/{m['resultTabsOverflow']}"
        )
        for x in t:
            lines.append(f"    - {x['tab']:7s} '{x['label']}' aria='{x['ariaLabel']}' title='{x['title']}' "
                         f"sel={x['ariaSelected']} on={x['on']} {x['w']}×{x['h']} bg={x['bg']}")
        for k, v in m["clicks"].items():
            lines.append(f"    click {k:7s} -> shown={v['shown']} on={v['on']} h2={v['heading']}")
        lines.append(f"    consoleErrors={m['consoleErrors']}")
    return "\n".join(lines)


if __name__ == "__main__":
    mode = sys.argv[1] if len(sys.argv) > 1 else "local"
    srv = None
    if mode == "local":
        srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"],
                               cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        time.sleep(1.2)
        url = "http://127.0.0.1:8765/diagnose/"
        prefix = "tool06-tabs2x2-local"
    else:
        url = "https://kbizlab.co.kr/diagnose/?v=20261205c"
        prefix = os.environ.get("SHOT_PREFIX", "tool06-tabs2x2")
    try:
        res = run(url, mode, shots_prefix=prefix)
        print(summarize(res))
        print(json.dumps(res, ensure_ascii=False, indent=1)[:4000])
    finally:
        if srv:
            srv.terminate()
