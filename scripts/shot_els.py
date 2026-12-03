import asyncio, os, sys
from playwright.async_api import async_playwright
BASE = sys.argv[1]; OUT = sys.argv[2]
SELS = [("#process","process"),("#contact","contact"),(".site-footer","footer"),("#youtube","youtube"),("#reviews","reviews")]
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
        pg = await b.new_page(viewport={"width":1440,"height":900})
        await pg.goto(BASE + "/", wait_until="networkidle")
        h = await pg.evaluate("()=>document.body.scrollHeight"); y=0
        while y<h:
            y+=600; await pg.evaluate("(y)=>window.scrollTo(0,y)", y); await pg.wait_for_timeout(90)
        await pg.wait_for_timeout(400)
        for sel,name in SELS:
            el = await pg.query_selector(sel)
            if not el: print("missing", sel); continue
            await el.scroll_into_view_if_needed()
            await pg.wait_for_timeout(250)
            await el.screenshot(path=f"{OUT}/{name}.png")
            print(name, "ok")
        await b.close()
asyncio.run(main())
