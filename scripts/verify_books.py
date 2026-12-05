import asyncio, sys, json
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
CLICK = (len(sys.argv) > 3 and sys.argv[3] == "click")


async def main():
    report = {"base": BASE, "cards": [], "zoom": {}, "clicks": [], "console": [], "broken": []}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        pg.on("console", lambda m: report["console"].append((m.type, m.text)) if m.type == "error" else None)
        pg.on("pageerror", lambda e: report["console"].append(("pageerror", str(e))))
        import time
        url = BASE + "/books.html?verify=" + str(int(time.time()))
        for attempt in range(3):
            try:
                resp = await pg.goto(url, wait_until="load", timeout=45000)
                break
            except Exception as e:
                print("goto retry", attempt, str(e)[:80])
                await pg.wait_for_timeout(2500)
        else:
            raise SystemExit("goto failed")
        report["status"] = resp.status if resp else None
        await pg.wait_for_timeout(600)

        # card inventory
        report["cards"] = await pg.evaluate("""() => Array.from(document.querySelectorAll('.shelf-card')).map(c => ({
            id: c.id,
            title: (c.querySelector('.shelf-card__title') || {}).textContent || '',
            cover: (c.querySelector('.shelf-card__img') || {}).getAttribute ? c.querySelector('.shelf-card__img').getAttribute('src') : null,
            natural: c.querySelector('.shelf-card__img') ? c.querySelector('.shelf-card__img').naturalWidth : 0,
            lazy: c.querySelector('.shelf-card__img') ? c.querySelector('.shelf-card__img').getAttribute('loading') : null,
            w: c.querySelector('.shelf-card__img') ? c.querySelector('.shelf-card__img').getAttribute('width') : null,
            h: c.querySelector('.shelf-card__img') ? c.querySelector('.shelf-card__img').getAttribute('height') : null,
            links: Array.from(c.querySelectorAll('.shelf-card__links a')).map(a => [a.textContent.trim(), a.href])
        }))""")
        report["broken"] = await pg.evaluate(
            "() => Array.from(document.images).filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc)")

        # zoom dialog
        first = pg.locator(".shelf-card__zoom").first
        await first.click()
        await pg.wait_for_timeout(450)
        report["zoom"] = await pg.evaluate("""() => {
            const b = document.getElementById('cover-zoom');
            const img = b.querySelector('img');
            return {open: b.classList.contains('is-open'), src: img.getAttribute('src'),
                    natural: img.naturalWidth, w: Math.round(img.getBoundingClientRect().width),
                    title: b.querySelector('h3').textContent, meta: b.querySelector('.cover-zoom__meta').textContent,
                    links: Array.from(b.querySelectorAll('.cover-zoom__links a')).map(a => [a.textContent, a.href]),
                    bodyOverflow: document.body.style.overflow};
        }""")
        await pg.screenshot(path=f"shots/books-{TAG}-zoom.png")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(350)
        report["zoom"]["closed_by_esc"] = await pg.evaluate("() => !document.getElementById('cover-zoom').classList.contains('is-open')")

        # click one link per market on the live page
        if CLICK:
            for market, sel in (("예스24", "#book-01 .shelf-card__links a:nth-child(1)"),
                                ("유페이퍼", "#book-01 .shelf-card__links a:nth-child(2)"),
                                ("부크크", "#book-01 .shelf-card__links a:nth-child(3)")):
                try:
                    async with ctx.expect_page(timeout=25000) as newpage_info:
                        await pg.click(sel)
                    np = await newpage_info.value
                    await np.wait_for_load_state("domcontentloaded", timeout=30000)
                    await np.wait_for_timeout(1200)
                    info = {"market": market, "url": np.url, "title": await np.title()}
                    report["clicks"].append(info)
                    print("CLICK", market, "->", info["url"], "|", info["title"][:70])
                    await np.close()
                except Exception as e:
                    report["clicks"].append({"market": market, "error": str(e)[:200]})
                    print("CLICK FAIL", market, str(e)[:150])

        await ctx.close()
        await b.close()
    print(json.dumps({k: v for k, v in report.items() if k != "cards"}, ensure_ascii=False)[:2000])
    print("cards:", len(report["cards"]), "covers loaded:", sum(1 for c in report["cards"] if c["natural"] > 0))
    json.dump(report, open(f"shots/books-{TAG}-report.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)


asyncio.run(main())
