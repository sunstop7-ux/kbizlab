import asyncio, json, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                     "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"
PAGES = ["/", "/books.html", "/education.html", "/privacy.html", "/members/"]


async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])
        for vw in ({"width": 1440, "height": 900}, {"width": 390, "height": 844}):
            ctx = await b.new_context(viewport=vw)
            pg = await ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append("pageerror:" + str(e)))
            for path in PAGES:
                errs.clear()
                r = await pg.goto(BASE + path, wait_until="load")
                await pg.wait_for_timeout(800)
                info = await pg.evaluate("""() => ({
                  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                  hasCard: !!document.getElementById('pwa-card'),
                  installBtn: (() => { const b = document.querySelector('[data-install-open]');
                      return b ? {hidden: b.hidden, w: Math.round(b.getBoundingClientRect().width)} : null; })(),
                  broken: Array.from(document.images).filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc)
                })""")
                out[f"{vw['width']}{path}"] = {"status": r.status, "errors": list(errs), **info}
            await ctx.close()
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))


asyncio.run(main())
