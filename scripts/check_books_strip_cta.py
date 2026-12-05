"""하단 띠 CTA 문구 변경 검증 — 로컬·라이브 공용.

사용법: python3 scripts/check_books_strip_cta.py [base_url] [prefix]
"""
import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
PREFIX = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)

CLOSE_POP = "() => { const c = document.querySelector('[data-lecture-close]'); if (c) c.click(); return true; }"

STATE = """() => {
  const s = document.getElementById('books-strip');
  const cta = s.querySelector('.books-strip__cta');
  const inner = cta.querySelector('span');
  const cr = cta.getBoundingClientRect();
  const cs = getComputedStyle(cta);
  const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.2;
  return {
    stripH: Math.round(s.getBoundingClientRect().height),
    stripOpen: s.classList.contains('is-open'),
    ctaText: cta.textContent.replace(/\\s+/g, ' ').trim(),
    ctaW: Math.round(cr.width * 10) / 10,
    ctaH: Math.round(cr.height * 10) / 10,
    ctaRight: Math.round(cr.right),
    ctaLines: Math.round((inner.getBoundingClientRect().height) / lh),
    innerH: Math.round(inner.getBoundingClientRect().height * 10) / 10,
    lh: lh,
    font: cs.fontSize,
    stripVar: getComputedStyle(document.documentElement).getPropertyValue('--books-strip-h').trim(),
    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ctaOverflow: cta.scrollWidth - cta.clientWidth,
    href: cta.getAttribute('href'),
    vw: window.innerWidth,
    scrollY: window.scrollY,
    bodyClass: document.body.className,
    booksBottom: Math.round(document.getElementById("books").getBoundingClientRect().bottom + window.scrollY),
    textBlockW: Math.round(s.querySelector('.books-strip__text').getBoundingClientRect().width),
  };
}"""

SCROLL = """(off) => {
  const b = document.getElementById('books');
  window.scrollTo(0, b.getBoundingClientRect().bottom + window.scrollY + off);
}"""


async def one(browser, w, h, name, file_tag):
    ctx = await browser.new_context(viewport={"width": w, "height": h})
    pg = await ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append((m.type, m.text)) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    r = await pg.goto(BASE + "/?v=" + str(os.getpid()), wait_until="load")
    await pg.wait_for_timeout(1800)
    await pg.evaluate(CLOSE_POP)
    await pg.wait_for_timeout(400)
    # 지연 로딩 이미지가 늘어나면 문서 높이가 커지므로, 여러 번 나눠 내려 목표 지점을 다시 잡는다
    for _ in range(5):
        await pg.evaluate(SCROLL, 420)
        await pg.wait_for_timeout(400)
    await pg.wait_for_timeout(600)
    st = await pg.evaluate(STATE)
    path = f"{OUT}/{file_tag}-{name}.png"
    await pg.screenshot(path=path)
    # 띠 영역만 잘라 저장(문구 확인용)
    el = await pg.query_selector("#books-strip")
    strip_path = f"{OUT}/{file_tag}-{name}-strip.png"
    await el.screenshot(path=strip_path)
    await ctx.close()
    return {"viewport": f"{w}x{h}", "status": r.status if r else None, "state": st,
            "console_errors": errs, "shot": path, "strip_shot": strip_path}


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        res = []
        for w, h, name in [(1440, 900, "1440"), (390, 844, "390")]:
            res.append(await one(b, w, h, name, PREFIX))
        await b.close()
    print(json.dumps(res, ensure_ascii=False, indent=2))
    with open(f"verify/books-strip-cta-{PREFIX}.json", "w") as f:
        json.dump(res, f, ensure_ascii=False, indent=2)


asyncio.run(main())
