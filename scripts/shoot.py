import asyncio, json, sys, os
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)

PAGES = [("index", "/"), ("edu", "/education.html"), ("books", "/books.html"), ("privacy", "/privacy.html")]

async def audit(browser, path):
    ctx = await browser.new_context(viewport={"width": 1440, "height": 950})
    pg = await ctx.new_page()
    msgs = []
    pg.on("console", lambda m: msgs.append((m.type, m.text)) if m.type == "error" else None)
    pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e))))
    pg.on("requestfailed", lambda r: msgs.append(("requestfailed", r.url + " " + str(r.failure))))
    resp = await pg.goto(BASE + path, wait_until="networkidle")
    await pg.wait_for_timeout(800)
    # scroll to load lazy images
    h = await pg.evaluate("() => document.body.scrollHeight")
    y = 0
    while y < h:
        y += 700
        await pg.evaluate("(y) => window.scrollTo(0, y)", y)
        await pg.wait_for_timeout(120)
    await pg.evaluate("() => window.scrollTo(0,0)")
    await pg.wait_for_timeout(400)
    broken = await pg.evaluate("""() => Array.from(document.images)
        .filter(i => i.naturalWidth === 0 && i.currentSrc)
        .map(i => i.currentSrc)""")
    over = await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
    info = {"status": resp.status if resp else None, "console": msgs, "broken": broken, "overflow": over}
    return ctx, pg, info

async def main():
    result = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # ---- index desktop with interactions
        ctx, pg, info = await audit(b, "/")
        await pg.screenshot(path=f"{OUT}/index-desktop.png", full_page=True)
        # modal
        await pg.click('[data-item="welfare"]')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{OUT}/index-modal.png")
        modal_title = await pg.inner_text(".modal__title")
        modal_open = await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')")
        modal_blocks = await pg.evaluate("() => document.querySelectorAll('.modal__body .mblock').length")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(400)
        modal_closed = await pg.evaluate("() => !document.getElementById('item-modal').classList.contains('is-open')")
        # all 19 items openable
        opened = 0
        for i in range(1, 20):
            ids = ["jangwan","credit","incorporate","ip","welfare","lab","venture","innobiz","mainbiz","g2b","military","social","parts","roottech","iso","rnd","employ","insurance","electric"]
            await pg.click(f'[data-item="{ids[i-1]}"]')
            await pg.wait_for_timeout(120)
            if await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')"):
                opened += 1
            await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(80)
        # reviews expand
        before = await pg.evaluate("() => document.querySelectorAll('.review').length")
        hidden_visible_before = await pg.evaluate("() => document.querySelectorAll('.reviews__hidden .review').length")
        await pg.click(".reviews__more-btn")
        await pg.wait_for_timeout(400)
        expanded = await pg.evaluate("() => getComputedStyle(document.querySelector('.reviews__hidden')).display")
        btn_label = await pg.inner_text(".reviews__more-btn .label")
        await pg.locator("#reviews").scroll_into_view_if_needed()
        await pg.screenshot(path=f"{OUT}/index-reviews-open.png")
        # lightbox
        await pg.click(".shot:nth-child(2)")
        await pg.wait_for_timeout(500)
        lb_open = await pg.evaluate("() => document.getElementById('lightbox').classList.contains('is-open')")
        lb_src = await pg.evaluate("() => document.querySelector('.lightbox img').getAttribute('src')")
        await pg.screenshot(path=f"{OUT}/index-lightbox.png")
        await pg.keyboard.press("Escape")
        info.update({"modal_title": modal_title, "modal_open": modal_open, "modal_blocks": modal_blocks,
                     "modal_closed": modal_closed, "items_opened": opened, "reviews": before,
                     "reviews_hidden": hidden_visible_before, "reviews_display": expanded,
                     "reviews_btn": btn_label, "lightbox": lb_open, "lightbox_src": lb_src})
        result["index"] = info
        await ctx.close()

        # ---- index mobile
        m = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page()
        await mp.goto(BASE + "/", wait_until="networkidle")
        await mp.wait_for_timeout(600)
        mh = await mp.evaluate("() => document.body.scrollHeight")
        my = 0
        while my < mh:
            my += 600
            await mp.evaluate("(y) => window.scrollTo(0, y)", my)
            await mp.wait_for_timeout(110)
        await mp.evaluate("() => window.scrollTo(0,0)")
        await mp.wait_for_timeout(500)
        await mp.screenshot(path=f"{OUT}/index-mobile.png", full_page=True)
        await mp.screenshot(path=f"{OUT}/index-mobile-hero.png")
        mov = await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
        # mobile menu
        await mp.click(".nav-toggle")
        await mp.wait_for_timeout(400)
        await mp.screenshot(path=f"{OUT}/index-mobile-menu.png")
        result["mobile"] = {"overflow": mov}
        await m.close()

        # ---- other pages
        for name, path in PAGES[1:]:
            ctx, pg, info = await audit(b, path)
            await pg.screenshot(path=f"{OUT}/{name}-desktop.png", full_page=True)
            mm = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True)
            p2 = await mm.new_page()
            await p2.goto(BASE + path, wait_until="networkidle")
            await p2.wait_for_timeout(400)
            await p2.screenshot(path=f"{OUT}/{name}-mobile.png", full_page=True)
            info["mobile_overflow"] = await p2.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            result[name] = info
            await ctx.close(); await mm.close()

        await b.close()
    print(json.dumps(result, ensure_ascii=False, indent=1))

asyncio.run(main())
