import asyncio, os, sys
from playwright.async_api import async_playwright
BASE=sys.argv[1]; OUT=sys.argv[2]
async def main():
    os.makedirs(OUT, exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
        # family modal (pc)
        pg = await b.new_page(viewport={"width":1440,"height":900})
        await pg.goto(BASE+"/", wait_until="networkidle")
        await pg.wait_for_timeout(500)
        await pg.click("[data-family-open]")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{OUT}/family-modal.png")
        await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        # item modal via chip
        chip = await pg.query_selector(".chip")
        if chip:
            await chip.scroll_into_view_if_needed(); await chip.click()
            await pg.wait_for_timeout(700)
            await pg.screenshot(path=f"{OUT}/item-modal.png")
            await pg.keyboard.press("Escape"); await pg.wait_for_timeout(300)
        # PWA card — 강제 표시
        await pg.evaluate("""() => { const c=document.getElementById('pwa-card'); if(c){c.hidden=false;c.classList.add('is-open');
            const p=c.querySelector('[data-pwa-pane="prompt"]'); if(p) p.hidden=false;} }""")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/pwa-card.png")
        await pg.close()
        # mobile menu
        m = await b.new_page(viewport={"width":390,"height":844})
        await m.goto(BASE+"/", wait_until="networkidle")
        await m.wait_for_timeout(400)
        await m.click(".nav-toggle")
        await m.wait_for_timeout(600)
        await m.screenshot(path=f"{OUT}/mobile-menu.png")
        await m.close()
        # mobile pwa card
        m2 = await b.new_page(viewport={"width":390,"height":844})
        await m2.goto(BASE+"/", wait_until="networkidle")
        await m2.wait_for_timeout(400)
        await m2.evaluate("""() => { const c=document.getElementById('pwa-card'); if(c){c.hidden=false;c.classList.add('is-open');
            const p=c.querySelector('[data-pwa-pane="prompt"]'); if(p) p.hidden=false;} }""")
        await m2.wait_for_timeout(400)
        await m2.screenshot(path=f"{OUT}/mobile-pwa-card.png")
        await m2.close()
        await b.close()
asyncio.run(main())
