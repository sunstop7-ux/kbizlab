import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = "https://kbizlab.co.kr"
OUT = "verify"
os.makedirs(OUT, exist_ok=True)

async def main():
    result = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()

        for name, path in [("hero", "/"), ("edu", "/education.html"), ("books", "/books.html"), ("privacy", "/privacy.html")]:
            ctx = await b.new_context(viewport={"width": 1440, "height": 950}, device_scale_factor=1)
            pg = await ctx.new_page()
            msgs = []
            pg.on("console", lambda m: msgs.append((m.type, m.text)) if m.type == "error" else None)
            pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e))))
            pg.on("requestfailed", lambda r: msgs.append(("requestfailed", r.url + " " + str(r.failure))))
            resp = await pg.goto(BASE + path, wait_until="networkidle", timeout=60000)
            await pg.wait_for_timeout(900)
            h = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < h:
                y += 700
                await pg.evaluate("(y) => window.scrollTo(0, y)", y)
                await pg.wait_for_timeout(120)
            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(400)
            broken = await pg.evaluate("""() => Array.from(document.images)
                .filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc)""")
            over = await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            canonical = await pg.evaluate("""() => (document.querySelector('link[rel=canonical]')||{}).href || null""")
            ogurl = await pg.evaluate("""() => (document.querySelector('meta[property="og:url"]')||{}).content || null""")
            if name == "hero":
                await pg.screenshot(path=f"{OUT}/kbizlab-co-kr-hero.png")
            result[path] = {"status": resp.status if resp else None, "url": pg.url,
                            "console": msgs, "broken": broken, "overflow": over,
                            "canonical": canonical, "og_url": ogurl}
            await ctx.close()

        # mobile hero
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True)
        pg = await ctx.new_page()
        m_msgs = []
        pg.on("console", lambda m: m_msgs.append((m.type, m.text)) if m.type == "error" else None)
        pg.on("pageerror", lambda e: m_msgs.append(("pageerror", str(e))))
        await pg.goto(BASE + "/", wait_until="networkidle", timeout=60000)
        await pg.wait_for_timeout(900)
        await pg.screenshot(path=f"{OUT}/kbizlab-co-kr-hero-mobile.png")
        result["mobile"] = {"console": m_msgs}
        await ctx.close()

        # old github.io URL should land on new domain
        ctx = await b.new_context(viewport={"width": 1200, "height": 800})
        pg = await ctx.new_page()
        await pg.goto("https://sunstop7-ux.github.io/kbizlab/", wait_until="load", timeout=60000)
        await pg.wait_for_timeout(500)
        result["old_url_final"] = pg.url
        await ctx.close()

        await b.close()

    print(json.dumps(result, ensure_ascii=False, indent=2))

asyncio.run(main())
