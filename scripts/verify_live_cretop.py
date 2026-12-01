import asyncio, os, sys, json, time
from playwright.async_api import async_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = os.path.join(ROOT, "verify")
BASE = "https://kbizlab.co.kr"
V = str(int(time.time()))


async def snap(b, name, vp, dsf, url, path, full=True, clip=None):
    ctx = await b.new_context(viewport=vp, device_scale_factor=dsf)
    pg = await ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    await pg.goto(url, wait_until="networkidle")
    await pg.wait_for_timeout(800)
    if full:
        h = await pg.evaluate("() => document.body.scrollHeight")
        y = 0
        while y < h:
            y += int(vp["height"] * 0.7)
            await pg.evaluate("(v) => window.scrollTo({top:v,behavior:'instant'})", y)
            await pg.wait_for_timeout(100)
        await pg.evaluate("() => window.scrollTo(0,0)")
        await pg.wait_for_timeout(400)
    await pg.screenshot(path=path, full_page=full, clip=clip)
    metrics = await pg.evaluate("""() => {
      const box = s => { const e = document.querySelector(s); if (!e) return null;
        const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        return {l: Math.round(r.left), r: Math.round(r.right), w: Math.round(r.width), disp: cs.display}; };
      const cards = [...document.querySelectorAll('.tool-card')].map(c => ({
        no: (c.querySelector('.tool-card__no')||{}).innerText,
        name: (c.querySelector('h3')||{}).innerText,
        href: (c.querySelector('.tool-card__cta')||{}).href || null,
        tags: [...c.querySelectorAll('.tool-card__tags li')].map(x => x.innerText),
      }));
      const grid = document.querySelector('.tool-grid');
      return {
        vw: window.innerWidth,
        title: document.title,
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        header: box('.site-header .container'),
        brand: box('.brand'),
        actions: box('.header-actions'),
        membersHeaderBtn: box('.header-cta-members'),
        phoneHeaderBtn: box('.header-cta-phone'),
        toggle: box('.nav-toggle'),
        overlap: (() => { const b = document.querySelector('.brand'), a = document.querySelector('.header-actions');
          if (!b || !a) return null; return Math.round(a.getBoundingClientRect().left - b.getBoundingClientRect().right); })(),
        gridCols: grid ? getComputedStyle(grid).gridTemplateColumns : null,
        cards,
        keywords: (document.querySelector('meta[name=keywords]')||{}).content || '',
        heroPhoneBtn: [...document.querySelectorAll('.hero .btn, .hero__actions .btn')].map(e => e.innerText.trim()),
      };
    }""")
    metrics["console"] = errs
    await ctx.close()
    print(name, json.dumps(metrics, ensure_ascii=False))


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        await snap(b, "members-pc", {"width": 1440, "height": 950}, 1,
                   f"{BASE}/members/?v={V}", os.path.join(OUT, "members-cretop-pc.png"))
        await snap(b, "members-mobile", {"width": 390, "height": 844}, 2,
                   f"{BASE}/members/?v={V}", os.path.join(OUT, "members-cretop-mobile.png"))
        await snap(b, "home-mobile", {"width": 390, "height": 844}, 2,
                   f"{BASE}/?v={V}", os.path.join(OUT, "home-mobile-members-btn.png"),
                   full=False)
        await snap(b, "home-mobile360", {"width": 360, "height": 800}, 3,
                   f"{BASE}/?v={V}", os.path.join(OUT, "home-mobile360-members-btn.png"),
                   full=False)
        await snap(b, "home-pc", {"width": 1440, "height": 950}, 1,
                   f"{BASE}/?v={V}", os.path.join(OUT, "home-pc-header.png"),
                   full=False, clip={"x": 0, "y": 0, "width": 1440, "height": 90})
        await b.close()

asyncio.run(main())
