"""패밀리 카드 제목 줄바꿈 확인 — 폭별 title 줄 수/줄 텍스트."""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8815").rstrip("/")

JS = """() => {
  const cards = [...document.querySelectorAll('.family-card')];
  return cards.map(c => {
    const h = c.querySelector('h3');
    const r = h.getBoundingClientRect();
    const lh = parseFloat(getComputedStyle(h).lineHeight) || 1;
    const range = document.createRange(); range.selectNodeContents(h);
    const rects = [...range.getClientRects()].map(q => Math.round(q.top));
    const lines = [...new Set(rects)].length;
    return {name: h.textContent.trim(), lines, h: Math.round(r.height),
            overflow: Math.max(0, h.scrollWidth - h.clientWidth),
            cardW: Math.round(c.getBoundingClientRect().width)};
  });
}"""


async def run():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, mobile in [(1440, False), (1024, False), (768, False), (430, True), (390, True), (360, True), (320, True)]:
            ctx = await b.new_context(viewport={"width": w, "height": 900}, is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
            pg = await ctx.new_page()
            await pg.goto(BASE + "/", wait_until="networkidle")
            if mobile:
                await pg.tap(".nav-toggle")
                await pg.wait_for_timeout(400)
                await pg.tap(".mobile-menu__family")
            else:
                await pg.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
                await pg.wait_for_timeout(600)
                await pg.click(".footer__family [data-family-open]")
            await pg.wait_for_timeout(600)
            out[w] = await pg.evaluate(JS)
            if w in (360, 320):
                await pg.evaluate("""() => { const b=document.querySelector('.family-modal__body'); b.scrollTop = document.querySelectorAll('.family-card')[4].offsetTop - 10; }""")
                await pg.wait_for_timeout(300)
                await pg.screenshot(path=f"verify/wrap-{w}.png")
            await ctx.close()
        await b.close()
    for w, v in out.items():
        print(w, [(x["name"][:28], x["lines"], x["overflow"], x["cardW"]) for x in v])
    print("max_overflow", max(x["overflow"] for v in out.values() for x in v))


asyncio.run(run())
