import asyncio, sys, time
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://kbizlab.co.kr"
PAGES = ["/", "/education.html", "/privacy.html", "/books.html", "/members/"]


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        for path in PAGES:
            pg = await ctx.new_page()
            msgs = []
            pg.on("console", lambda m: msgs.append((m.type, m.text[:120])) if m.type == "error" else None)
            pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e)[:120])))
            try:
                resp = await pg.goto(BASE + path + ("?smoke=" + str(int(time.time())) if "?" not in path else ""),
                                     wait_until="load", timeout=45000)
                await pg.wait_for_timeout(900)
                broken = await pg.evaluate("() => Array.from(document.images).filter(i => i.naturalWidth === 0 && i.currentSrc).length")
                over = await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
                print(path, resp.status if resp else None, "broken", broken, "overflow", over, "console", msgs[:3])
            except Exception as e:
                print(path, "ERR", str(e)[:120])
            await pg.close()
        await b.close()


asyncio.run(main())
