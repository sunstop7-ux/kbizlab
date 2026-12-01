import asyncio, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/kbizlab-site"
PAGES = ["/index.html", "/education.html", "/books.html", "/privacy.html"]
BAD = ["건국대", "한성대", "대학원", "석사과정", "alumniOf", "Konkuk"]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h in [(1440, 950), (390, 844)]:
            for path in PAGES:
                ctx = await b.new_context(viewport={"width": w, "height": h})
                pg = await ctx.new_page()
                errs = []
                pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
                pg.on("pageerror", lambda e: errs.append(str(e)))
                await pg.goto(BASE + path, wait_until="load")
                await pg.wait_for_timeout(600)
                total = await pg.evaluate("() => document.body.scrollHeight")
                y = 0
                while y < total:
                    y += int(h * 0.7)
                    await pg.evaluate("(v) => window.scrollTo({top: v, behavior: 'instant'})", y)
                    await pg.wait_for_timeout(120)
                await pg.wait_for_timeout(400)
                info = await pg.evaluate("""() => ({
                    overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                    broken: [...document.images].filter(i => i.naturalWidth === 0).map(i => i.currentSrc),
                    hiddenReveal: [...document.querySelectorAll('.reveal')].filter(e => !e.classList.contains('is-in')).length,
                    text: document.body.innerText
                })""")
                hits = [t for t in BAD if t in info["text"]] + [t for t in BAD if t in await pg.content()]
                print(f"{w}px {path}: overflowX={info['overflowX']} broken={info['broken']} reveal-not-in={info['hiddenReveal']} education_hits={sorted(set(hits))} console={errs}")
                await ctx.close()
        await b.close()

asyncio.run(main())
