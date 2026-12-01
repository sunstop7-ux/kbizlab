import asyncio, os, sys, json
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
BASE = "file://" + ROOT
OUT = os.path.join(ROOT, "verify", "local")
os.makedirs(OUT, exist_ok=True)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, w, h, dsf in (("w320", 320, 800, 2), ("w360", 360, 800, 3), ("w390", 390, 844, 2),
                                ("w430", 430, 900, 2), ("tab768", 768, 1000, 1), ("pc1440", 1440, 950, 1)):
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dsf)
            pg = await ctx.new_page()
            await pg.goto(BASE + "/index.html", wait_until="load")
            await pg.wait_for_timeout(300)
            m = await pg.evaluate("""() => {
              const r = s => { const e = document.querySelector(s); if (!e) return null;
                const b = e.getBoundingClientRect(); const cs = getComputedStyle(e);
                return {l: Math.round(b.left), r: Math.round(b.right), w: Math.round(b.width), h: Math.round(b.height), disp: cs.display}; };
              const bd = r('.brand'), ac = r('.header-actions'), mb = r('.header-cta-members'),
                    ph = r('.header-cta-phone'), tg = r('.nav-toggle'), ct = r('.site-header .container');
              return {
                vw: window.innerWidth,
                brand: bd, actions: ac, membersBtn: mb, phoneBtn: ph, toggle: tg, container: ct,
                gapBrandActions: (bd && ac) ? ac.l - bd.r : null,
                brandOverflow: (() => { const e = document.querySelector('.brand'); return e ? e.scrollWidth - Math.round(e.getBoundingClientRect().width) : null; })(),
                docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                btnText: (document.querySelector('.header-cta-members span') || {}).innerText,
                toggleVisible: tg ? tg.disp !== 'none' : false,
              };
            }""")
            print(name, json.dumps(m, ensure_ascii=False))
            await pg.screenshot(path=os.path.join(OUT, f"header-{name}.png"), clip={"x": 0, "y": 0, "width": w, "height": 120})
            await ctx.close()
        await b.close()

asyncio.run(main())
