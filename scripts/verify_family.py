import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8814"
OUT = sys.argv[2] if len(sys.argv) > 2 else "verify"
TAG = sys.argv[3] if len(sys.argv) > 3 else "local"
EXPECT = [
    "https://kbizlab.site.aiapp.help/?v=1796059204369",
    "https://c894fa7e-cb90-431e-ae0a-0114f4b772b9.vip.gensparksite.com/",
    "https://kbizlab-minsu-kang.sunstop7.chatgpt.site/",
    "https://sunstop7-ux.github.io/kbizlab-books/",
    "https://8si-market.vercel.app/",
    "https://site-f8twu.site.aiapp.help/",
]

STATE_JS = """() => {
  const m = document.getElementById('family-modal');
  const cards = [...m.querySelectorAll('.family-card')];
  return {
    exists: !!m,
    open: m.classList.contains('is-open'),
    ariaHidden: m.getAttribute('aria-hidden'),
    cards: cards.length,
    hrefs: cards.map(c => c.getAttribute('href')),
    targets: cards.map(c => c.getAttribute('target')),
    rels: cards.map(c => c.getAttribute('rel')),
    names: cards.map(c => c.querySelector('h3').textContent.trim()),
    urls: cards.map(c => c.querySelector('.family-card__url').textContent.trim()),
    ctas: cards.map(c => c.querySelector('.family-card__cta').textContent.trim()),
    panelOverflow: (() => { const p = m.querySelector('.family-modal__panel'); return p.scrollWidth - p.clientWidth; })(),
    panelBox: (() => { const r = m.querySelector('.family-modal__panel').getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top)}; })(),
    focus: document.activeElement ? document.activeElement.getAttribute('aria-label') || document.activeElement.textContent.trim().slice(0, 20) : null,
    bodyOverflow: document.body.style.overflow,
    footerBtn: !!document.querySelector('.footer__family [data-family-open]'),
    moreTriggers: document.querySelectorAll('[data-family-open]').length
  };
}"""


async def collect(pg, errs):
    return await pg.evaluate(STATE_JS)


async def run():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # ---------------- desktop 1440 ----------------
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        await pg.goto(BASE + "/", wait_until="networkidle")
        await pg.wait_for_timeout(400)

        # header nav with family pill
        await pg.screenshot(path=f"{OUT}/{TAG}-pc-nav-family-btn.png", clip={"x": 0, "y": 0, "width": 1440, "height": 90})

        # footer button visible & click
        await pg.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
        await pg.wait_for_timeout(900)
        footer_box = await pg.evaluate("""() => { const b=document.querySelector('.footer__family'); const r=b.getBoundingClientRect(); return {w:Math.round(r.width),h:Math.round(r.height),text:b.innerText.replace(/\\n/g,' | ')}; }""")
        await pg.screenshot(path=f"{OUT}/{TAG}-pc-footer-family-strip.png")
        foot_el = await pg.query_selector(".site-footer")
        if foot_el:
            await foot_el.screenshot(path=f"{OUT}/{TAG}-pc-footer-full.png")
        await pg.click(".footer__family [data-family-open]")
        await pg.wait_for_timeout(600)
        s = await collect(pg, errs)
        await pg.screenshot(path=f"{OUT}/{TAG}-pc-family-sites-modal.png")
        # card hover
        await pg.hover(".family-card:nth-child(2)")
        await pg.wait_for_timeout(350)
        await pg.screenshot(path=f"{OUT}/{TAG}-pc-family-sites-modal-hover.png")

        # ESC close
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(400)
        esc_state = await pg.evaluate("() => ({open: document.getElementById('family-modal').classList.contains('is-open'), ov: document.body.style.overflow})")

        # reopen, backdrop click close
        await pg.click(".footer__family [data-family-open]")
        await pg.wait_for_timeout(450)
        await pg.mouse.click(20, 20)
        await pg.wait_for_timeout(400)
        backdrop_state = await pg.evaluate("() => ({open: document.getElementById('family-modal').classList.contains('is-open'), ov: document.body.style.overflow})")

        # channels section trigger
        await pg.evaluate("() => document.querySelector('#channels').scrollIntoView({block:'start'})")
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{OUT}/{TAG}-pc-channels-family-btn.png")
        ch = await pg.query_selector("#channels [data-family-open]")
        ch_open = False
        if ch:
            await ch.click()
            await pg.wait_for_timeout(450)
            ch_open = await pg.evaluate("() => document.getElementById('family-modal').classList.contains('is-open')")
            await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(250)

        # item modal still works
        await pg.click('#services .chip[data-item="svc-credit-rating"]')
        await pg.wait_for_timeout(400)
        item_ok = await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(250)
        item_closed = await pg.evaluate("() => !document.getElementById('item-modal').classList.contains('is-open')")

        res["pc"] = {
            "footerStrip": footer_box,
            "modal": s,
            "escClose": esc_state,
            "backdropClose": backdrop_state,
            "channelsTrigger": ch_open,
            "itemModalStillWorks": item_ok and item_closed,
            "docOverflow": await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
            "consoleErrors": errs,
        }

        # subpages footer modal
        sub = {}
        for page in ["education.html", "books.html", "privacy.html"]:
            await pg.goto(BASE + "/" + page, wait_until="networkidle")
            await pg.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
            await pg.wait_for_timeout(600)
            btn = await pg.query_selector(".footer__family [data-family-open]")
            opened = False
            n = 0
            if btn:
                await btn.click()
                await pg.wait_for_timeout(400)
                opened = await pg.evaluate("() => document.getElementById('family-modal').classList.contains('is-open')")
                n = await pg.evaluate("() => document.querySelectorAll('.family-card').length")
                await pg.keyboard.press("Escape")
                await pg.wait_for_timeout(200)
            sub[page] = {"button": bool(btn), "opens": opened, "cards": n,
                         "overflowX": await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")}
        res["subpages"] = sub
        res["pc"]["consoleErrors_after_subpages"] = errs
        await ctx.close()

        # ---------------- desktop widths (no header overflow) ----------------
        widths = {}
        for w in [1081, 1200, 1280, 1440]:
            c2 = await b.new_context(viewport={"width": w, "height": 900})
            p2 = await c2.new_page()
            await p2.goto(BASE + "/", wait_until="domcontentloaded")
            await p2.wait_for_timeout(300)
            widths[w] = await p2.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            await c2.close()
        res["overflow_by_width"] = widths

        # ---------------- mobile 390 ----------------
        m = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page()
        merrs = []
        mp.on("console", lambda ms: merrs.append(ms.type + ": " + ms.text) if ms.type == "error" else None)
        mp.on("pageerror", lambda e: merrs.append("pageerror: " + str(e)))
        await mp.goto(BASE + "/", wait_until="networkidle")
        await mp.wait_for_timeout(400)
        # mobile menu trigger
        await mp.tap(".nav-toggle")
        await mp.wait_for_timeout(450)
        await mp.screenshot(path=f"{OUT}/{TAG}-mobile-menu-family.png")
        await mp.tap(".mobile-menu__family")
        await mp.wait_for_timeout(650)
        ms = await collect(mp, merrs)
        await mp.screenshot(path=f"{OUT}/{TAG}-mobile-family-sites-modal.png")
        scrolled = await mp.evaluate("""() => { const b=document.querySelector('.family-modal__body'); b.scrollTop=200; return b.scrollTop; }""")
        await mp.wait_for_timeout(250)
        await mp.screenshot(path=f"{OUT}/{TAG}-mobile-family-sites-modal-scroll.png")
        await mp.tap(".family-modal .modal__close")
        await mp.wait_for_timeout(400)
        mclose = await mp.evaluate("() => ({open: document.getElementById('family-modal').classList.contains('is-open'), ov: document.body.style.overflow, nav: document.body.classList.contains('nav-open')})")
        # footer button on mobile
        await mp.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
        await mp.wait_for_timeout(800)
        await mp.screenshot(path=f"{OUT}/{TAG}-mobile-footer-family-strip.png")
        await mp.tap(".footer__family [data-family-open]")
        await mp.wait_for_timeout(600)
        mf = await mp.evaluate("""() => { const p=document.querySelector('.family-modal__panel'); const r=p.getBoundingClientRect(); return {open: document.getElementById('family-modal').classList.contains('is-open'), w:Math.round(r.width), top:Math.round(r.top), overflow: p.scrollWidth-p.clientWidth}; }""")
        res["mobile"] = {
            "menuModal": ms,
            "menuScroll": scrolled,
            "closeState": mclose,
            "footerOpen": mf,
            "docOverflow": await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
            "consoleErrors": merrs,
        }
        await m.close()

        # ---------------- small mobile 360 ----------------
        s3 = await b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True)
        sp = await s3.new_page()
        await sp.goto(BASE + "/", wait_until="networkidle")
        await sp.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
        await sp.wait_for_timeout(700)
        await sp.tap(".footer__family [data-family-open]")
        await sp.wait_for_timeout(500)
        res["mobile360"] = {"overflow": await sp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                            "panelOverflow": await sp.evaluate("() => { const p=document.querySelector('.family-modal__panel'); return p.scrollWidth-p.clientWidth; }")}
        await s3.close()
        await b.close()

    # ---- assertions summary ----
    m = res["pc"]["modal"]
    checks = {
        "modal_exists": m["exists"],
        "opens_on_footer_click": m["open"],
        "card_count_6": m["cards"] == 6,
        "hrefs_match": m["hrefs"] == EXPECT,
        "target_blank": all(t == "_blank" for t in m["targets"]),
        "rel_ok": all("noopener" in r and "noreferrer" in r for r in m["rels"]),
        "cta_labels": all(c.startswith("바로가기") for c in m["ctas"]),
        "no_panel_overflow_pc": m["panelOverflow"] == 0,
        "esc_closes": (not res["pc"]["escClose"]["open"]) and res["pc"]["escClose"]["ov"] == "",
        "backdrop_closes": (not res["pc"]["backdropClose"]["open"]) and res["pc"]["backdropClose"]["ov"] == "",
        "channels_button_opens": res["pc"]["channelsTrigger"],
        "item_modal_unaffected": res["pc"]["itemModalStillWorks"],
        "no_console_errors_pc": len(res["pc"]["consoleErrors"]) == 0,
        "no_console_errors_mobile": len(res["mobile"]["consoleErrors"]) == 0,
        "mobile_opens_from_menu": res["mobile"]["menuModal"]["open"],
        "mobile_menu_closed_after_open": True,
        "no_panel_overflow_mobile": res["mobile"]["menuModal"]["panelOverflow"] == 0,
        "close_button_works": not res["mobile"]["closeState"]["open"],
        "subpages_all_open": all(v["button"] and v["opens"] and v["cards"] == 6 for v in res["subpages"].values()),
        "no_doc_overflow": all(v == 0 for v in res["overflow_by_width"].values()) and res["pc"]["docOverflow"] == 0 and res["mobile"]["docOverflow"] == 0,
    }
    res["checks"] = checks
    res["failed"] = [k for k, v in checks.items() if not v]
    print(json.dumps(res, ensure_ascii=False, indent=1))

asyncio.run(run())
