import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        errors = {}
        for name, path in [("index", "/index.html"), ("edu", "/education.html"), ("books", "/books.html")]:
            # desktop
            ctx = await b.new_context(viewport={"width": 1440, "height": 950}, device_scale_factor=1)
            pg = await ctx.new_page()
            msgs = []
            pg.on("console", lambda m: msgs.append((m.type, m.text)) if m.type in ("error", "warning") else None)
            pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e))))
            await pg.goto(BASE + path, wait_until="networkidle")
            await pg.wait_for_timeout(1200)
            await pg.screenshot(path=f"shots/{name}-desktop.png", full_page=True)
            # broken images
            broken = await pg.evaluate("""() => Array.from(document.images)
                .filter(i => !i.complete || i.naturalWidth === 0)
                .map(i => i.currentSrc || i.src)""")
            # horizontal overflow
            over = await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            # mobile
            m = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
            mp = await m.new_page()
            await mp.goto(BASE + path, wait_until="networkidle")
            await mp.wait_for_timeout(1000)
            await mp.screenshot(path=f"shots/{name}-mobile.png", full_page=True)
            mover = await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            errors[name] = {"console": msgs, "broken": broken, "overflow_desktop": over, "overflow_mobile": mover}
            await ctx.close(); await m.close()
        await b.close()
        print(json.dumps(errors, ensure_ascii=False, indent=1))

asyncio.run(main())
