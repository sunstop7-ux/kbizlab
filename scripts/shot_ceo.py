import asyncio, sys, base64
from playwright.async_api import async_playwright
from PIL import Image

BASE = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/kbizlab-site/index.html"
PREFIX = sys.argv[2] if len(sys.argv) > 2 else ""


async def capture(pg, cdp, path):
    res = await cdp.send("Page.captureScreenshot", {"format": "png", "captureBeyondViewport": False, "fromSurface": True})
    open(path, "wb").write(base64.b64decode(res["data"]))


async def shoot(b, name, w, h, out_png):
    ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=2)
    pg = await ctx.new_page()
    cdp = await ctx.new_cdp_session(pg)
    await pg.goto(BASE, wait_until="load")
    await pg.wait_for_timeout(1000)
    await pg.evaluate("() => { const h = document.querySelector('header'); if (h) h.style.visibility = 'hidden'; }")
    await pg.wait_for_timeout(300)
    top = await pg.evaluate("() => document.querySelector('#ceo').getBoundingClientRect().top + window.scrollY")
    height = await pg.evaluate("() => document.querySelector('#ceo').getBoundingClientRect().height")
    tiles, pos, end = [], top, top + height
    i = 0
    while pos < end - 1:
        await pg.evaluate("(v) => window.scrollTo({top: v, behavior: 'instant'})", pos)
        await pg.wait_for_timeout(1600)
        dbg = await pg.evaluate("() => [Math.round(scrollY), Math.round(document.querySelector('#ceo').getBoundingClientRect().top), (document.elementFromPoint(innerWidth/2, innerHeight/2)||{}).className]")
        print(name, "tile", i, dbg)
        p = f"{out_png}.tile{i}.png"
        await pg.evaluate("() => { const d = document.createElement('div'); d.id='__repaint'; d.style.cssText='position:fixed;inset:0;pointer-events:none;background:rgba(0,0,0,0.002);z-index:99999'; document.body.appendChild(d); }")
        await pg.wait_for_timeout(700)
        await pg.evaluate("() => document.getElementById('__repaint').remove()")
        await pg.wait_for_timeout(300)
        await capture(pg, cdp, p)
        await pg.wait_for_timeout(400)
        await capture(pg, cdp, p)
        tiles.append(p)
        pos += h
        i += 1
    ims = [Image.open(t) for t in tiles]
    crops, pos = [], top
    for im in ims:
        s = im.width / w
        vis_h = min(h, end - pos)
        crops.append(im.crop((0, 0, im.width, int(vis_h * s))))
        pos += h
    out = Image.new("RGB", (crops[0].width, sum(c.height for c in crops)), "white")
    yy = 0
    for c in crops:
        out.paste(c, (0, yy))
        yy += c.height
    out.save(out_png)
    print(name, {"top": round(top), "height": round(height), "tiles": len(tiles), "size": out.size})
    await ctx.close()


async def main():
    mode = sys.argv[3] if len(sys.argv) > 3 else "both"
    async with async_playwright() as p:
        b = await p.chromium.launch()
        if mode in ("both", "pc"):
            await shoot(b, "pc", 1440, 950, f"verify/{PREFIX}pc-1440-ceo.png")
        if mode in ("both", "mobile"):
            await shoot(b, "mobile", 390, 844, f"verify/{PREFIX}mobile-ceo.png")
        await b.close()

asyncio.run(main())
