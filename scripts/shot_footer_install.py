import asyncio, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                     "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"
OUT = "verify"


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])
        for name, vw, mobile in (("pc", {"width": 1440, "height": 900}, False),
                                 ("mobile", {"width": 390, "height": 844}, True)):
            ctx = await b.new_context(viewport=vw, is_mobile=mobile, has_touch=mobile, device_scale_factor=2)
            pg = await ctx.new_page()
            await pg.goto(BASE + "/", wait_until="load")
            await pg.wait_for_timeout(700)
            await pg.evaluate("() => document.querySelector('.footer__bottom').scrollIntoView({block:'center'})")
            await pg.wait_for_timeout(500)
            el = await pg.query_selector(".footer__bottom")
            await el.screenshot(path=f"{OUT}/footer-install-{name}.png")
            print("saved", name, await pg.evaluate("() => document.querySelector('[data-install-open]').textContent"))
            await ctx.close()
        await b.close()


asyncio.run(main())
