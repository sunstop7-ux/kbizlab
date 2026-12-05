import asyncio, sys, time
from playwright.async_api import async_playwright

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        ctx = await b.new_context(viewport={"width": 1440, "height": 1200})
        pg = await ctx.new_page()
        await pg.goto("https://kbizlab.co.kr/books.html?clip=" + str(int(time.time())), wait_until="load", timeout=45000)
        await pg.wait_for_timeout(900)
        el = await pg.query_selector(".books-shelf")
        await el.scroll_into_view_if_needed()
        await pg.wait_for_timeout(700)
        await el.screenshot(path="shots/books-live-shelf.png")
        hero = await pg.query_selector("body")
        await pg.evaluate("() => window.scrollTo(0,0)")
        await pg.wait_for_timeout(500)
        await pg.screenshot(path="shots/books-live-top-1440.png", clip={"x": 0, "y": 0, "width": 1440, "height": 950})
        await b.close()

asyncio.run(main())
