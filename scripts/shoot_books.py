import asyncio, sys, os
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)

SIZES = [(390, 844), (768, 1024), (1440, 950)]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in SIZES:
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            pg = await ctx.new_page()
            msgs = []
            pg.on("console", lambda m: msgs.append((m.type, m.text)) if m.type == "error" else None)
            pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e))))
            pg.on("requestfailed", lambda r: msgs.append(("requestfailed", r.url + " " + str(r.failure))))
            import time
            url = BASE + "/books.html?shot=" + str(int(time.time()))
            resp = None
            for attempt in range(3):
                try:
                    resp = await pg.goto(url, wait_until="load", timeout=45000)
                    break
                except Exception as e:
                    print("goto retry", attempt, str(e)[:70])
                    await pg.wait_for_timeout(2500)
            await pg.wait_for_timeout(500)
            # scroll through to trigger lazy loading
            height = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < height:
                y += 600
                await pg.evaluate("(y) => window.scrollTo(0, y)", y)
                await pg.wait_for_timeout(90)
            await pg.evaluate("() => window.scrollTo(0, 0)")
            await pg.wait_for_timeout(400)

            info = await pg.evaluate("""() => {
              const imgs = Array.from(document.images);
              const broken = imgs.filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc);
              const shelf = document.querySelector('.books-shelf');
              const cs = shelf ? getComputedStyle(shelf).gridTemplateColumns : '';
              const cols = cs ? cs.split(' ').length : 0;
              const cards = document.querySelectorAll('.shelf-card').length;
              const coverImgs = document.querySelectorAll('.shelf-card__img').length;
              const kpi = document.querySelectorAll('.books-kpi__item').length;
              return {
                broken, cols, cards, coverImgs, kpi,
                overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                title: document.title,
                heroHasShelf: !!document.querySelector('.page-hero .books-shelf'),
                imgHeights: Array.from(document.querySelectorAll('.shelf-card__img')).map(i => Math.round(i.getBoundingClientRect().height)),
                docH: document.body.scrollHeight
              };
            }""")
            path = f"{OUT}/books-{TAG}-{w}.png"
            await pg.screenshot(path=path, full_page=True)
            print(w, resp.status if resp else None, info, "console:", msgs[:6])
            print("  shot:", path)
            await ctx.close()
        await b.close()


asyncio.run(main())
