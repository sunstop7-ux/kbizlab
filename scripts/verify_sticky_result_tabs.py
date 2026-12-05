#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""결과 탭 sticky 해제 검증 — 로컬 전용(2026-12-05).

확인
  · 390×844 : 스크롤 후 결과 탭 바가 따라오지 않음(computed position = static),
              문서 가로 넘침 0, 결과 탭 4개 정상 동작
  · 768 / 1440 : sticky 유지(computed = sticky), 레이아웃 변화 없음
  · 인쇄 : 탭 바 미포함, A4 쪽수
  · 콘솔 오류 0
  · 스크린샷 shots/tool06-sticky-<w>-scrolled.png (390·1440)

사용: DIAG_GATE_PW=<비번> python3 scripts/verify_sticky_result_tabs.py
  비밀번호는 환경변수로만 받고 어떤 파일에도 남기지 않는다.
"""
import io
import json
import os
import subprocess
import sys
import time

from playwright.sync_api import sync_playwright
from pypdf import PdfReader

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHOTS = os.path.join(ROOT, "shots")
GATE_PW = os.environ.get("DIAG_GATE_PW") or os.environ.get("GATE_PW", "")

MEASURE = r"""
() => {
  const rt = document.querySelector('#screen-result .result-tabs');
  const tabs = [...document.querySelectorAll('#screen-result .result-tabs .tab')];
  const cs = getComputedStyle(rt);
  const r = rt.getBoundingClientRect();
  return {
    position: cs.position,
    top: cs.top,
    display: cs.display,
    zIndex: cs.zIndex,
    rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
    scrollY: Math.round(window.scrollY),
    docScrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
    tabCount: tabs.length,
    tabs: tabs.map(t => ({ key: t.dataset.rtab, w: Math.round(t.getBoundingClientRect().width),
                           h: Math.round(t.getBoundingClientRect().height),
                           inside: t.getBoundingClientRect().left >= -0.5 &&
                                   t.getBoundingClientRect().right <= window.innerWidth + 0.5 }))
  };
}
"""

CLICK_JS = r"""
(key) => {
  const b = document.querySelector('#screen-result .result-tabs .tab[data-rtab="' + key + '"]');
  b.click();
  const shown = [...document.querySelectorAll('#screen-result .rpane')]
    .filter(p => getComputedStyle(p).display !== 'none').map(p => p.dataset.rpane);
  const on = [...document.querySelectorAll('#screen-result .result-tabs .tab')]
    .filter(x => x.classList.contains('is-on')).map(x => x.dataset.rtab);
  return { shown, on };
}
"""


def unlock(page):
    if not GATE_PW:
        return "no-pw"
    if page.query_selector("#gatePw"):
        page.fill("#gatePw", GATE_PW)
        page.click("#gateBtn")
        try:
            page.wait_for_selector("#gateScreen", state="detached", timeout=8000)
        except Exception:
            pass
    return "locked" if page.query_selector("#gatePw") else "unlocked"


def main():
    base = "http://127.0.0.1:8765"
    srv = subprocess.Popen([sys.executable, "-m", "http.server", "8765", "--bind", "127.0.0.1"],
                           cwd=ROOT, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.2)
    out = {}
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch()
            for w, h in [(390, 844), (768, 900), (1440, 900)]:
                ctx = browser.new_context(viewport={"width": w, "height": h},
                                          device_scale_factor=2 if w == 390 else 1)
                page = ctx.new_page()
                errs = []
                page.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
                page.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
                page.goto(base + "/diagnose/", wait_until="load")
                gate = unlock(page)
                page.click("#btnSample1")
                page.click("#btnDiagnose1")
                page.wait_for_selector("#screen-result:not(.hidden)", timeout=15000)
                page.wait_for_timeout(600)

                before = page.evaluate(MEASURE)
                clicks = {}
                for key in ["cert", "value", "succ", "docs"]:
                    clicks[key] = page.evaluate(CLICK_JS, key)
                    page.wait_for_timeout(220)
                page.evaluate(CLICK_JS, "cert")
                page.wait_for_timeout(250)

                # 아래로 스크롤 — 표·본문이 탭 바 뒤로 가려지는지
                page.mouse.move(1, 1)
                page.evaluate("window.scrollTo(0, 700)")
                page.wait_for_timeout(400)
                after = page.evaluate(MEASURE)
                if w in (390, 1440):
                    page.screenshot(path=os.path.join(SHOTS, "tool06-sticky-%d-scrolled.png" % w),
                                    full_page=False)

                out[str(w)] = {"gate": gate, "before": before, "after700": after,
                               "clicks": clicks, "consoleErrors": errs}
                ctx.close()

            # ── 인쇄 ─────────────────────────────────────
            ctx = browser.new_context(viewport={"width": 1440, "height": 900})
            page = ctx.new_page()
            page.goto(base + "/diagnose/", wait_until="load")
            unlock(page)
            page.click("#btnSample1")
            page.click("#btnDiagnose1")
            page.wait_for_selector("#screen-result:not(.hidden)", timeout=15000)
            page.wait_for_timeout(800)
            page.emulate_media(media="print")
            page.wait_for_timeout(300)
            pr = page.evaluate(r"""
            () => {
              const rt = document.querySelector('#screen-result .result-tabs');
              const doc = document.getElementById('printDoc');
              return {
                tabsDisplay: rt ? getComputedStyle(rt).display : null,
                printDocDisplay: doc ? getComputedStyle(doc).display : null,
                printDocHeight: doc ? Math.round(doc.getBoundingClientRect().height) : null,
                bodyScrollH: document.documentElement.scrollHeight
              };
            }
            """)
            pdf_bytes = page.pdf(format="A4", print_background=True)
            pages = len(PdfReader(io.BytesIO(pdf_bytes)).pages)
            with open(os.path.join(SHOTS, "tool06-sticky-print.pdf"), "wb") as f:
                f.write(pdf_bytes)
            out["print"] = {"tabsDisplayInPrint": pr["tabsDisplay"], "printDocDisplay": pr["printDocDisplay"],
                            "printDocHeight": pr["printDocHeight"], "a4Pages": pages}
            ctx.close()
            browser.close()
    finally:
        srv.terminate()

    for w in ["390", "768", "1440"]:
        d = out[w]
        print("[%s] gate=%s console=%s" % (w, d["gate"], d["consoleErrors"]))
        print("   before: position=%s top=%s h=%s rect=%s docScrollWidth=%s/%s tabs=%s inside=%s" % (
            d["before"]["position"], d["before"]["top"], d["before"]["rect"]["h"], d["before"]["rect"],
            d["before"]["docScrollWidth"], d["before"]["innerWidth"], d["before"]["tabCount"],
            [t["inside"] for t in d["before"]["tabs"]]))
        print("   after700: position=%s scrollY=%s rect=%s docScrollWidth=%s/%s" % (
            d["after700"]["position"], d["after700"]["scrollY"], d["after700"]["rect"],
            d["after700"]["docScrollWidth"], d["after700"]["innerWidth"]))
        print("   clicks: " + " | ".join("%s→%s(on %s)" % (k, v["shown"], v["on"]) for k, v in d["clicks"].items()))
    print("[print]", json.dumps(out["print"], ensure_ascii=False))
    print(json.dumps(out, ensure_ascii=False, indent=1)[:3000])


if __name__ == "__main__":
    main()
