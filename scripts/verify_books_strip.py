"""저서 표지 하단 고정 띠(홈 전용) 검증 — 로컬·라이브 공용.

사용법: python3 scripts/verify_books_strip.py [base_url] [out_prefix]
  예) python3 scripts/verify_books_strip.py http://localhost:8811 local
      python3 scripts/verify_books_strip.py https://kbizlab.co.kr live
"""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)
RESULT = {}

CLOSE_POP = """() => {
  const c = document.querySelector('[data-lecture-close]');
  if (c) c.click();
  return true;
}"""

STRIP_STATE = """() => {
  const s = document.getElementById('books-strip');
  if (!s) return null;
  const cs = getComputedStyle(s);
  const r = s.getBoundingClientRect();
  return {
    hidden: s.hidden,
    isOpen: s.classList.contains('is-open'),
    display: cs.display,
    opacity: cs.opacity,
    visibility: cs.visibility,
    rect: {top: Math.round(r.top), bottom: Math.round(r.bottom), height: Math.round(r.height)},
    vh: window.innerHeight,
    bodyPadBottom: getComputedStyle(document.body).paddingBottom,
    stripVar: getComputedStyle(document.documentElement).getPropertyValue('--books-strip-h').trim(),
    role: s.getAttribute('role'),
    ariaLabel: s.getAttribute('aria-label'),
    closeLabel: (s.querySelector('[data-books-strip-close]') || {}).getAttribute
      ? s.querySelector('[data-books-strip-close]').getAttribute('aria-label') : null,
    ctaHref: (s.querySelector('.books-strip__cta') || {}).href || null,
    ctaText: (s.querySelector('.books-strip__cta') || {}).textContent || null,
    text: (s.querySelector('.books-strip__text') || {}).innerText || null,
    covers: Array.from(s.querySelectorAll('.books-strip__cover')).map(p => {
      const img = p.querySelector('img');
      const css = getComputedStyle(p);
      return {shown: css.display !== 'none', src: img.currentSrc.split('/').pop(),
              w: Math.round(p.getBoundingClientRect().width),
              natural: img.naturalWidth + 'x' + img.naturalHeight,
              lazy: img.getAttribute('loading')};
    }),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth
  };
}"""


async def strip_shot(pg, name, extra_css=""):
    path = f"{OUT}/{name}.png"
    await pg.screenshot(path=path)
    return path


async def scroll_past_books(pg, offset=420):
    """저서 섹션 끝을 지나 조금 더 내린다 (띠가 떠야 하는 위치)."""
    y = await pg.evaluate("""() => {
      const b = document.getElementById('books');
      return b.getBoundingClientRect().bottom + window.scrollY;
    }""")
    await pg.evaluate("(y) => window.scrollTo(0, y)", y + offset)
    await pg.wait_for_timeout(700)
    return y


async def run_viewport(browser, w, h, tag):
    ctx = await browser.new_context(viewport={"width": w, "height": h})
    pg = await ctx.new_page()
    errs, reqs = [], []
    pg.on("console", lambda m: errs.append((m.type, m.text)) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    pg.on("requestfailed", lambda r: errs.append(("requestfailed", r.url)))
    pg.on("request", lambda r: reqs.append(r.url))
    resp = await pg.goto(BASE + "/", wait_until="load")
    await pg.wait_for_timeout(1800)  # 특강 팝업(1.2s)까지 뜬 상태
    await pg.evaluate(CLOSE_POP)
    await pg.wait_for_timeout(450)

    info = {"status": resp.status if resp else None}
    info["top"] = await pg.evaluate(STRIP_STATE)
    await pg.screenshot(path=f"{OUT}/books-strip-{tag}-top.png")

    # 저서 섹션 중간 — 아직 띠가 뜨면 안 된다
    await pg.evaluate("""() => {
      const b = document.getElementById('books');
      window.scrollTo(0, b.getBoundingClientRect().top + window.scrollY + 120);
    }""")
    await pg.wait_for_timeout(500)
    info["in_books"] = await pg.evaluate(STRIP_STATE)

    line = await scroll_past_books(pg)
    info["past_books"] = await pg.evaluate(STRIP_STATE)
    await pg.screenshot(path=f"{OUT}/books-strip-{tag}-open.png")

    # 닫기 → 같은 세션에서 새로고침해도 안 뜨는지
    await pg.click("[data-books-strip-close]")
    await pg.wait_for_timeout(450)
    info["closed"] = await pg.evaluate(STRIP_STATE)
    await pg.screenshot(path=f"{OUT}/books-strip-{tag}-closed.png")

    await pg.reload(wait_until="load")
    await pg.wait_for_timeout(1600)
    await pg.evaluate(CLOSE_POP)
    await pg.wait_for_timeout(400)
    await scroll_past_books(pg)
    info["after_reload"] = await pg.evaluate(STRIP_STATE)

    # 새 탭(=새 세션)에서는 다시 떠야 한다
    pg2 = await ctx.new_page()
    await pg2.goto(BASE + "/", wait_until="load")
    await pg2.wait_for_timeout(1800)
    await pg2.evaluate(CLOSE_POP)
    await pg2.wait_for_timeout(300)
    await scroll_past_books(pg2)
    info["new_tab"] = await pg2.evaluate(STRIP_STATE)
    await pg2.close()

    # 키보드 도달성 — Tab 으로 닫기 버튼까지 가는지
    pg3 = await ctx.new_page()
    await pg3.goto(BASE + "/", wait_until="load")
    await pg3.wait_for_timeout(1500)
    await pg3.evaluate(CLOSE_POP)
    await scroll_past_books(pg3)
    reached = await pg3.evaluate("""() => {
      const btn = document.querySelector('[data-books-strip-close]');
      const cta = document.querySelector('.books-strip__cta');
      btn.focus();
      return {close: document.activeElement === btn, cta: cta.tabIndex};
    }""")
    focus_order = []
    await pg3.evaluate("() => document.querySelector('.books-strip__cta').focus()")
    await pg3.keyboard.press("Tab")
    focus_order.append(await pg3.evaluate("() => document.activeElement.className"))
    await pg3.keyboard.press("Shift+Tab")
    focus_order.append(await pg3.evaluate("() => document.activeElement.className"))
    info["keyboard"] = {"reached": reached, "tab_order": focus_order}
    # Tab 으로 실제 도달하는지 처음부터 훑는다
    await pg3.evaluate("() => document.body.focus()")
    order = []
    for _ in range(40):
        await pg3.keyboard.press("Tab")
        cls = await pg3.evaluate("() => document.activeElement.className || document.activeElement.tagName")
        order.append(cls)
        if "books-strip__close" in str(cls):
            break
    info["keyboard"]["close_reached_by_tab"] = any("books-strip__close" in str(c) for c in order)
    await pg3.close()

    # 액세서빌리티 이름 — role/aria-label 로 실제로 찾히는지
    snap = {
        "complementary_저서안내": await ctx.pages[0].get_by_role("complementary", name="저서 안내").count(),
        "button_닫기": await ctx.pages[0].get_by_role("button", name="닫기", exact=True).count(),
        "link_표지보기": await ctx.pages[0].get_by_role("link", name="표지 보기").count(),
    }
    info["requests_total"] = len(reqs)
    info["requests_mini"] = [u.split("/")[-1] for u in reqs if "/books/mini/" in u]
    info["errors"] = errs
    await ctx.close()
    return info, snap


async def overlap_check(browser):
    """특강 팝업·앱 설치 안내와 겹치지 않는지 (띠가 떠 있는 390 화면)."""
    ctx = await browser.new_context(viewport={"width": 390, "height": 844})
    pg = await ctx.new_page()
    await pg.goto(BASE + "/", wait_until="load")
    await pg.wait_for_timeout(2000)
    y = await pg.evaluate("""() => {
      const b = document.getElementById('books');
      return b.getBoundingClientRect().bottom + window.scrollY;
    }""")
    await pg.evaluate("(y) => window.scrollTo(0, y)", y + 420)
    await pg.wait_for_timeout(900)
    data = await pg.evaluate("""() => {
      const r = el => { const b = el.getBoundingClientRect(); return {top: Math.round(b.top), bottom: Math.round(b.bottom)}; };
      const s = document.getElementById('books-strip');
      const pop = document.getElementById('lecture-pop');
      return {
        stripTop: r(s).top,
        popOpen: pop && pop.classList.contains('is-open'),
        pop: pop && pop.classList.contains('is-open') ? r(pop) : null,
        overlapPx: pop && pop.classList.contains('is-open') ? Math.max(0, r(pop).bottom - r(s).top) : 0
      };
    }""")
    await pg.screenshot(path=f"{OUT}/books-strip-390-with-popup.png")
    await ctx.close()
    return data


async def bottom_and_menu_check(browser):
    """띠가 떠 있을 때 ①페이지 맨 끝(푸터)이 가려지지 않는지 ②모바일 메뉴를 열면 띠가 숨는지."""
    out = {}
    for w, h in ((1440, 950), (390, 844)):
        ctx = await browser.new_context(viewport={"width": w, "height": h})
        pg = await ctx.new_page()
        await pg.goto(BASE + "/", wait_until="load")
        await pg.wait_for_timeout(1700)
        await pg.evaluate(CLOSE_POP)
        await pg.wait_for_timeout(300)
        y = await pg.evaluate("""() => {
          const b = document.getElementById('books');
          return b.getBoundingClientRect().bottom + window.scrollY;
        }""")
        await pg.evaluate("(y) => window.scrollTo(0, y)", y + 420)
        await pg.wait_for_timeout(600)
        await pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
        await pg.wait_for_timeout(900)
        out[f"bottom_{w}"] = await pg.evaluate("""() => {
          const f = document.querySelector('.site-footer .footer__bottom');
          const s = document.getElementById('books-strip');
          const fb = f.getBoundingClientRect(), sb = s.getBoundingClientRect();
          return {footerBottom: Math.round(fb.bottom), stripTop: Math.round(sb.top),
                  covered: Math.round(fb.bottom - sb.top),
                  atBottom: Math.round(window.scrollY + window.innerHeight) >= document.body.scrollHeight - 2,
                  overlap: fb.bottom > sb.top};
        }""")
        await pg.screenshot(path=f"{OUT}/books-strip-{w}-pagebottom.png")
        if w < 700:
            await pg.click(".nav-toggle")
            await pg.wait_for_timeout(500)
            out[f"menu_{w}"] = await pg.evaluate("""() => {
              const s = document.getElementById('books-strip');
              const cs = getComputedStyle(s);
              return {navOpen: document.body.classList.contains('nav-open'), opacity: cs.opacity, visibility: cs.visibility};
            }""")
            await pg.screenshot(path=f"{OUT}/books-strip-{w}-menuopen.png")
        await ctx.close()
    return out


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h, tag in ((1440, 950, "1440"), (768, 1024, "768"), (390, 844, "390")):
            info, snap = await run_viewport(b, w, h, tag)
            RESULT[tag] = info
            with open(f"verify/books-strip-{TAG}-{tag}-a11y.json", "w", encoding="utf-8") as f:
                json.dump(snap, f, ensure_ascii=False, indent=2)
        RESULT["popup_overlap_390"] = await overlap_check(b)
        RESULT["bottom_and_menu"] = await bottom_and_menu_check(b)
        # 좁은 폭 가로 넘침
        narrow = {}
        for w in (320, 360):
            ctx = await b.new_context(viewport={"width": w, "height": 800})
            pg = await ctx.new_page()
            await pg.goto(BASE + "/", wait_until="load")
            await pg.wait_for_timeout(1600)
            await pg.evaluate(CLOSE_POP)
            await pg.wait_for_timeout(300)
            y = await pg.evaluate("""() => {
              const b = document.getElementById('books');
              return b.getBoundingClientRect().bottom + window.scrollY;
            }""")
            await pg.evaluate("(y) => window.scrollTo(0, y)", y + 420)
            await pg.wait_for_timeout(700)
            narrow[w] = await pg.evaluate(STRIP_STATE)
            narrow[w]["pageOverflow"] = await pg.evaluate(
                "() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            await pg.screenshot(path=f"{OUT}/books-strip-{w}-open.png")
            await ctx.close()
        RESULT["narrow"] = narrow
        await b.close()
    print(json.dumps(RESULT, ensure_ascii=False, indent=2))
    with open(f"verify/books-strip-{TAG}.json", "w", encoding="utf-8") as f:
        json.dump(RESULT, f, ensure_ascii=False, indent=2)


asyncio.run(main())
