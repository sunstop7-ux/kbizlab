import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = "https://kbizlab.co.kr"
OUT = sys.argv[1] if len(sys.argv) > 1 else "verify"
os.makedirs(OUT, exist_ok=True)


async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("PW_CHROME", ""))
        for name, vp, dsf in (("pc", {"width": 1440, "height": 950}, 1), ("mobile", {"width": 390, "height": 844}, 2)):
            ctx = await b.new_context(viewport=vp, device_scale_factor=dsf)
            pg = await ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            r = await pg.goto(BASE + "/members/?v=" + name, wait_until="networkidle")
            await pg.wait_for_timeout(900)
            h = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < h:
                y += int(vp["height"] * 0.7)
                await pg.evaluate("(v) => window.scrollTo({top:v,behavior:'instant'})", y)
                await pg.wait_for_timeout(110)
            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(500)
            await pg.screenshot(path=os.path.join(OUT, f"members-{name}.png"), full_page=True)
            out[name] = await pg.evaluate("""() => {
              const hdr = document.querySelector('.site-header .container');
              const cta = document.querySelector('.tool-card__cta');
              return {
                status: document.title,
                ox: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                headerOx: hdr.scrollWidth - hdr.clientWidth,
                broken: [...document.images].filter(i => i.naturalWidth === 0).map(i => i.currentSrc),
                canonical: document.querySelector('link[rel=canonical]').href,
                ogurl: document.querySelector('meta[property="og:url"]').content,
                ctaHref: cta ? cta.href : null,
                ctaTarget: cta ? cta.target : null,
                cards: document.querySelectorAll('.tool-card').length,
                navMembers: !!document.querySelector('.nav a.nav__members'),
                navMembersVisible: (() => { const e = document.querySelector('.nav a.nav__members'); return e ? !!(e.offsetParent) : false })(),
                footerLinks: [...document.querySelectorAll('.footer__col a[href*="members"]')].map(a => a.getAttribute('href')),
                h1: document.querySelector('h1').innerText,
              };
            }""")
            out[name]["console"] = errs
            if name == "mobile":
                await pg.click(".nav-toggle")
                await pg.wait_for_timeout(500)
                await pg.screenshot(path=os.path.join(OUT, "members-mobile-menu.png"))
                out["mobileMenuMembers"] = await pg.evaluate("() => !!document.querySelector('.mobile-menu a[href*=\"members\"]')")
            await ctx.close()

        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        await pg.goto(BASE + "/?v=nav", wait_until="networkidle")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=os.path.join(OUT, "index-nav-members.png"), clip={"x": 0, "y": 0, "width": 1440, "height": 80})
        out["indexNav"] = await pg.evaluate("""() => {
          const g = s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), e.scrollWidth]; };
          const br = g('.brand'), na = g('.nav'), ac = g('.header-actions');
          return {brand: br, nav: na, actions: ac, gap: na[0] - br[1], squeeze: br[2] - (br[1] - br[0])};
        }""")
        await ctx.close()
        await b.close()
    for k, v in out.items():
        print(k, v)


asyncio.run(main())
