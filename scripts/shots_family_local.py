import asyncio
from playwright.async_api import async_playwright

BASE = "http://localhost:8817/index.html"

async def m():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        c = await b.new_context(viewport={"width": 1440, "height": 900})
        pg = await c.new_page()
        await pg.goto(BASE, wait_until="networkidle")
        await pg.wait_for_timeout(700)
        await pg.screenshot(path="verify/nav-pc.png", clip={"x": 0, "y": 0, "width": 1440, "height": 90})
        await pg.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
        await pg.wait_for_timeout(900)
        el = await pg.query_selector(".site-footer")
        await el.screenshot(path="verify/footer-strip-pc.png")
        await c.close()

        mm = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await mm.new_page()
        await mp.goto(BASE, wait_until="networkidle")
        await mp.wait_for_timeout(500)
        await mp.tap(".nav-toggle")
        await mp.wait_for_timeout(500)
        await mp.screenshot(path="verify/menu-mobile.png")
        await mp.tap(".mobile-menu__family")
        await mp.wait_for_timeout(600)
        await mp.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; const b=document.querySelector('.family-modal__body'); b.scrollTop=b.scrollHeight;}")
        await mp.wait_for_timeout(500)
        await mp.screenshot(path="verify/mobile-modal-bottom.png")
        await mp.tap(".family-modal .modal__close")
        await mp.wait_for_timeout(400)
        await mp.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
        await mp.wait_for_timeout(800)
        await mp.screenshot(path="verify/footer-strip-mobile.png")
        await mm.close()
        await b.close()

asyncio.run(m())
print("ok")
