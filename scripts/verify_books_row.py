"""홈 저서 섹션 표지 줄 + 하단 띠 노출 기준 검증.

사용법: python3 scripts/verify_books_row.py [base_url] [prefix]
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8844"
PREFIX = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)

METRICS = """() => {
  const d = document.documentElement;
  const sec = document.getElementById('books');
  const row = document.querySelector('.books-row');
  const list = document.querySelector('.books-row__list');
  const items = [...document.querySelectorAll('.books-row__item')].map(el => {
    const r = el.getBoundingClientRect();
    return {w: Math.round(r.width), h: Math.round(r.height), display: getComputedStyle(el).display,
            card: el.querySelector('a').getAttribute('href')};
  });
  const imgs = [...document.querySelectorAll('.books-row img')].map(i => ({
    src: i.getAttribute('src'), w: i.getAttribute('width'), h: i.getAttribute('height'),
    loading: i.getAttribute('loading'), natural: i.naturalWidth,
    boxW: Math.round(i.getBoundingClientRect().width), boxH: Math.round(i.getBoundingClientRect().height)}));
  const picks = [...document.querySelectorAll('.book-pick')].map(p => p.textContent.trim().slice(0, 24));
  const btns = [...document.querySelectorAll('#books .btn')].map(b => b.textContent.trim());
  return {
    vw: window.innerWidth,
    docOverflow: d.scrollWidth - d.clientWidth,
    secOverflow: sec.scrollWidth - sec.clientWidth,
    rowW: row ? Math.round(row.getBoundingClientRect().width) : null,
    listScrollW: list ? list.scrollWidth : null,
    listClientW: list ? list.clientWidth : null,
    listScrollable: list ? (list.scrollWidth - list.clientWidth > 2) : null,
    listSnap: list ? getComputedStyle(list).scrollSnapType : null,
    listOverflowX: list ? getComputedStyle(list).overflowX : null,
    items, imgs, picks, btns,
    stripH: document.getElementById('books-strip').getBoundingClientRect().height,
  };
}"""


async def strip_state(page):
    return await page.evaluate("""() => {
      const s = document.getElementById('books-strip');
      const sec = document.getElementById('books');
      const line = sec.getBoundingClientRect().bottom + window.scrollY;
      return {y: Math.round(window.scrollY), line: Math.round(line),
              open: s.classList.contains('is-open'), hidden: s.hidden,
              h: Math.round(s.getBoundingClientRect().height),
              docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
              bodyPad: getComputedStyle(document.body).paddingBottom};
    }""")


async def main():
    results = {}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for name, width, height in (("1440", 1440, 900), ("768", 768, 1024), ("390", 390, 844)):
            ctx = await browser.new_context(viewport={"width": width, "height": height},
                                            device_scale_factor=1)
            page = await ctx.new_page()
            errors, requests = [], []
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.on("request", lambda r: requests.append(r.url))
            await page.goto(BASE + "/", wait_until="load")
            await page.wait_for_timeout(600)

            first_load_reqs = [u for u in requests if "/assets/images/books/" in u]
            initial = await page.evaluate(METRICS)

            # 표지 줄까지 스크롤해서 실제 표지가 로드되는지
            await page.evaluate("""() => {
              const row = document.querySelector('.books-row');
              window.scrollTo(0, row.getBoundingClientRect().top + window.scrollY - 120);
            }""")
            await page.wait_for_timeout(900)
            loaded = await page.evaluate(METRICS)
            lazy_reqs = sorted({u.split('/')[-1] for u in requests if "/assets/images/books/card/" in u})

            # 섹션 캡처 (표지 줄 + 기존 목록·버튼이 함께 보이게) — 특강 팝업은 잠시 닫는다
            await page.evaluate("() => { const c = document.querySelector('[data-lecture-close]'); if (c) c.click(); }")
            await page.wait_for_timeout(400)
            box = await page.evaluate("""() => {
              const row = document.querySelector('#books .section-head');
              const grid = document.querySelector('#books .books__grid');
              const a = row.getBoundingClientRect(), b = grid.getBoundingClientRect();
              return {top: a.top + window.scrollY - 24, bottom: b.bottom + window.scrollY + 24};
            }""")
            await page.evaluate("(t) => window.scrollTo(0, t)", max(0, box["top"] - 96))
            await page.wait_for_timeout(700)
            await page.screenshot(path=f"{OUT}/books-section-{name}.png")
            await page.evaluate("(t) => window.scrollTo(0, t)", max(0, box["top"] - 96))
            await page.wait_for_timeout(200)
            await page.screenshot(
                path=f"{OUT}/books-section-{name}-crop.png", full_page=True,
                clip={"x": 0, "y": max(0, box["top"] - 96), "width": page.viewport_size["width"],
                      "height": box["bottom"] - box["top"] + 120},
            )

            # 표지 클릭 → books.html
            if width == 1440:
                await page.click(".books-row__item:first-child .books-row__card")
                await page.wait_for_load_state("load")
                clicked = page.url
                await page.goto(BASE + "/", wait_until="load")
                await page.wait_for_timeout(400)
            else:
                clicked = None

            # 띠 노출 기준 — 섹션 끝 +140 / +190(미노출) · +260(노출)
            st = {}
            for label, off in (("line-40", -40), ("line+140", 140), ("line+190", 190), ("line+260", 260)):
                await page.evaluate("""(off) => {
                  const sec = document.getElementById('books');
                  const line = sec.getBoundingClientRect().bottom + window.scrollY;
                  window.scrollTo(0, Math.max(0, line + off));
                }""", off)
                await page.wait_for_timeout(400)
                st[label] = await strip_state(page)

            await page.screenshot(path=f"{OUT}/books-strip-{name}.png")
            # 닫기 → 세션 기억
            await page.click("[data-books-strip-close]")
            await page.wait_for_timeout(400)
            st["after_close"] = await strip_state(page)
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            await page.wait_for_timeout(400)
            st["after_close_scrolled"] = await strip_state(page)
            stored = await page.evaluate("() => sessionStorage.getItem('kbz.booksStrip.dismissed')")
            await page.reload(wait_until="load")
            await page.evaluate("window.scrollTo(0, document.body.scrollHeight)")
            await page.wait_for_timeout(600)
            st["after_reload_bottom"] = await strip_state(page)
            await ctx.close()

            results[name] = {
                "initial": initial, "after_scroll": loaded,
                "first_load_book_requests": len(first_load_reqs),
                "card_requests_after_scroll": lazy_reqs,
                "click_target": clicked, "strip": st, "session": stored,
                "console_errors": errors,
            }
        # 390 가로 스크롤 동작
        ctx = await browser.new_context(viewport={"width": 390, "height": 844})
        page = await ctx.new_page()
        await page.goto(BASE + "/", wait_until="load")
        await page.wait_for_timeout(500)
        before = await page.evaluate("() => document.querySelector('.books-row__list').scrollLeft")
        await page.evaluate("() => document.querySelector('.books-row__list').scrollBy({left: 220})")
        await page.wait_for_timeout(500)
        after = await page.evaluate("() => document.querySelector('.books-row__list').scrollLeft")
        doc_after = await page.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        await page.evaluate("""() => { const l=document.querySelector('.books-row__list');
          window.scrollTo(0, l.getBoundingClientRect().top + window.scrollY - 260); }""")
        await page.wait_for_timeout(600)
        await page.screenshot(path=f"{OUT}/books-section-390-scrolled.png")
        results["390_scroll"] = {"scrollLeft_before": before, "scrollLeft_after": after,
                                 "docOverflow": doc_after}
        await ctx.close()
        await browser.close()
    print(json.dumps(results, ensure_ascii=False, indent=2))


asyncio.run(main())
