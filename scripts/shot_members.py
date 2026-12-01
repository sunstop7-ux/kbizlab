import asyncio, sys, os, threading, functools, http.server, socketserver
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PORT = 8817
OUT = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "verify")
os.makedirs(OUT, exist_ok=True)

Handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=ROOT)


class Q(socketserver.TCPServer):
    allow_reuse_address = True


srv = Q(("127.0.0.1", PORT), Handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{PORT}"


async def main():
    report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("PW_CHROME", ""))
        for name, vp in (("pc", {"width": 1440, "height": 950}), ("mobile", {"width": 390, "height": 844})):
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if name == "mobile" else 1)
            pg = await ctx.new_page()
            msgs = []
            pg.on("console", lambda m: msgs.append((m.type, m.text)) if m.type == "error" else None)
            pg.on("pageerror", lambda e: msgs.append(("pageerror", str(e))))
            resp = await pg.goto(BASE + "/members/", wait_until="networkidle")
            await pg.wait_for_timeout(700)
            h = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < h:
                y += 600
                await pg.evaluate("(y) => window.scrollTo(0, y)", y)
                await pg.wait_for_timeout(120)
            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=os.path.join(OUT, f"members-{name}.png"), full_page=True)
            info = await pg.evaluate("""() => {
                const hdr = document.querySelector('.site-header .container');
                const nav = document.querySelector('.nav');
                return {
                  overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                  headerOverflow: hdr ? hdr.scrollWidth - hdr.clientWidth : null,
                  navRight: nav ? Math.round(nav.getBoundingClientRect().right) : null,
                  actionsLeft: document.querySelector('.header-actions') ? Math.round(document.querySelector('.header-actions').getBoundingClientRect().left) : null,
                  broken: Array.from(document.images).filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc),
                  canonical: document.querySelector('link[rel=canonical]') ? document.querySelector('link[rel=canonical]').href : null,
                  ogurl: document.querySelector('meta[property="og:url"]') ? document.querySelector('meta[property="og:url"]').content : null,
                  title: document.title,
                  cards: document.querySelectorAll('.tool-card').length,
                  links: Array.from(document.querySelectorAll('a[href]')).map(a => a.getAttribute('href')).filter(x => x && !x.startsWith('#') && !x.startsWith('http') && !x.startsWith('mailto') && !x.startsWith('tel')),
                };
            }""")
            info["status"] = resp.status if resp else None
            info["console"] = msgs
            report[name] = info
            # mobile menu shot
            if name == "mobile":
                await pg.click(".nav-toggle")
                await pg.wait_for_timeout(500)
                await pg.screenshot(path=os.path.join(OUT, "members-mobile-menu.png"))
                await pg.click(".nav-toggle")
                await pg.wait_for_timeout(300)
            await ctx.close()
        # index nav check at 1440
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        await pg.goto(BASE + "/", wait_until="networkidle")
        await pg.wait_for_timeout(400)
        report["index"] = await pg.evaluate("""() => {
            const hdr = document.querySelector('.site-header .container');
            return {headerOverflow: hdr.scrollWidth - hdr.clientWidth,
                    navRight: Math.round(document.querySelector('.nav').getBoundingClientRect().right),
                    actionsLeft: Math.round(document.querySelector('.header-actions').getBoundingClientRect().left)};
        }""")
        await pg.screenshot(path=os.path.join(OUT, "index-nav-members.png"), clip={"x": 0, "y": 0, "width": 1440, "height": 80})
        await ctx.close()
        await b.close()
    print(report)


asyncio.run(main())
srv.shutdown()
