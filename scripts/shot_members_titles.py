import asyncio, os, sys
from playwright.async_api import async_playwright

# usage: python3 scripts/shot_members_titles.py <base_url> <out_prefix>
ARG = sys.argv[1] if len(sys.argv) > 1 else "https://kbizlab.co.kr"
PREFIX = sys.argv[2] if len(sys.argv) > 2 else "members-titles-updated"
OUT = "verify"
os.makedirs(OUT, exist_ok=True)

_srv = None
if ARG == "local":
    import http.server, socketserver, threading, functools
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=".")
    _srv = socketserver.TCPServer(("127.0.0.1", 8899), handler)
    threading.Thread(target=_srv.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:8899"
else:
    BASE = ARG


async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp, dsf in (("pc", {"width": 1440, "height": 950}, 1),
                              ("mobile", {"width": 390, "height": 844}, 2)):
            ctx = await b.new_context(viewport=vp, device_scale_factor=dsf)
            pg = await ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            r = await pg.goto(BASE + "/members/?t=" + name, wait_until="networkidle")
            await pg.wait_for_timeout(800)
            # scroll through to trigger reveal animations
            h = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < h:
                y += int(vp["height"] * 0.7)
                await pg.evaluate("(v) => window.scrollTo({top:v,behavior:'instant'})", y)
                await pg.wait_for_timeout(120)
            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(400)
            # card list screenshot
            grid = await pg.query_selector(".members-grid, .tool-grid, .tools-grid")
            if grid:
                await grid.screenshot(path=os.path.join(OUT, f"{PREFIX}-{name}-cards.png"))
            await pg.screenshot(path=os.path.join(OUT, f"{PREFIX}-{name}.png"), full_page=True)
            res[name] = await pg.evaluate("""() => {
              const cards = [...document.querySelectorAll('.tool-card')];
              return {
                title: document.title,
                overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                console: null,
                cards: cards.map(c => {
                  const h = c.querySelector('h3');
                  const cs = h ? getComputedStyle(h) : null;
                  const cr = c.getBoundingClientRect();
                  const hr = h ? h.getBoundingClientRect() : null;
                  const lh = cs ? parseFloat(cs.lineHeight) || 0 : 0;
                  const fs = cs ? parseFloat(cs.fontSize) : 0;
                  // count rendered lines
                  const lines = hr ? Math.round(hr.height / (lh || fs * 1.45)) : 0;
                  // overlaps with next element?
                  const next = h ? h.nextElementSibling : null;
                  const nr = next ? next.getBoundingClientRect() : null;
                  return {
                    text: h ? h.innerText : null,
                    cardW: Math.round(cr.width),
                    h3H: hr ? Math.round(hr.height) : null,
                    lines: lines,
                    hOverflow: h ? h.scrollWidth - h.clientWidth : null,
                    overlapNext: (hr && nr) ? Math.round(nr.top - hr.bottom) : null,
                    clipped: h ? h.scrollHeight > h.clientHeight + 1 : null,
                  };
                })
              };
            }""")
            res[name]["console"] = errs
            await ctx.close()
        await b.close()
    import json
    print(json.dumps(res, ensure_ascii=False, indent=1))


asyncio.run(main())
