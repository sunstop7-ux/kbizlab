import asyncio
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for w, h, tag in [(1440, 900, 'pc'), (390, 844, 'mobile')]:
            ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2)
            pg = await ctx.new_page()
            await pg.goto('http://127.0.0.1:8811/', wait_until='networkidle')
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'verify/logo-local-{tag}-header.png', clip={'x': 0, 'y': 0, 'width': w, 'height': 96})
            await pg.evaluate("() => window.scrollTo(0, document.body.scrollHeight)")
            await pg.wait_for_timeout(900)
            await pg.screenshot(path=f'verify/logo-local-{tag}-footer.png')
            hrefs = await pg.evaluate("() => Array.from(document.querySelectorAll('link[rel*=icon]')).map(l=>l.href)")
            print(tag, hrefs)
            await ctx.close()
        await b.close()

asyncio.run(main())
