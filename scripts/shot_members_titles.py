import asyncio, os, sys, json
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
    socketserver.TCPServer.allow_reuse_address = True
    _srv = socketserver.TCPServer(("127.0.0.1", 8901), handler)
    threading.Thread(target=_srv.serve_forever, daemon=True).start()
    BASE = "http://127.0.0.1:8901"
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
            await pg.goto(BASE + "/members/?t=" + name, wait_until="networkidle")
            await pg.wait_for_timeout(700)
            h = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < h:
                y += int(vp["height"] * 0.7)
                await pg.evaluate("(v) => window.scrollTo({top:v,behavior:'instant'})", y)
                await pg.wait_for_timeout(120)
            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(400)

            info = await pg.evaluate("""() => {
              const cards = [...document.querySelectorAll('.tool-card')];
              return {
                title: document.title,
                overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                cards: cards.map(c => {
                  const h = c.querySelector('h3');
                  const cs = h ? getComputedStyle(h) : null;
                  const cr = c.getBoundingClientRect();
                  const hr = h ? h.getBoundingClientRect() : null;
                  const lh = cs ? (parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.45) : 0;
                  const next = h ? h.nextElementSibling : null;
                  const nr = next ? next.getBoundingClientRect() : null;
                  return {
                    text: h ? h.innerText : null,
                    no: c.querySelector('.tool-card__no') ? c.querySelector('.tool-card__no').innerText : null,
                    cardW: Math.round(cr.width),
                    h3H: hr ? Math.round(hr.height) : null,
                    lines: hr ? Math.round(hr.height / lh) : null,
                    hOverflow: h ? h.scrollWidth - h.clientWidth : null,
                    overlapNext: (hr && nr) ? Math.round(nr.top - hr.bottom) : null,
                    clipped: h ? h.scrollHeight > h.clientHeight + 1 : null,
                    scrollY: window.scrollY,
                  };
                })
              };
            }""")

            # per-card viewport screenshots (kept below sticky header)
            for i in range(len(info["cards"])):
                el = (await pg.query_selector_all(".tool-card"))[i]
                box = await el.bounding_box()
                await pg.evaluate("(v) => window.scrollTo({top:v,behavior:'instant'})",
                                  max(0, box["y"] + (await pg.evaluate("() => window.scrollY")) - 210))
                await pg.wait_for_timeout(350)
                box2 = await el.bounding_box()
                sy = await pg.evaluate("() => window.scrollY")
                await pg.screenshot(path=os.path.join(OUT, f"{PREFIX}-{name}-card{i+1}.png"),
                                    clip={"x": max(0, box2["x"] - 6), "y": max(0, box2["y"] - 6),
                                          "width": min(vp["width"], box2["width"] + 12),
                                          "height": min(vp["height"], box2["height"] + 12)})
                info["cards"][i]["shotScrollY"] = sy

            await pg.evaluate("() => window.scrollTo(0,0)")
            await pg.wait_for_timeout(400)
            await pg.screenshot(path=os.path.join(OUT, f"{PREFIX}-{name}.png"), full_page=True)
            info["console"] = errs
            res[name] = info
            await ctx.close()
        await b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))


asyncio.run(main())
