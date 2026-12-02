"""KbizLab 리뉴얼 검수 — PC 1440×900 / 모바일 390×844 풀스크린·오버플로·콘솔·동작 확인.

사용:  LD_LIBRARY_PATH=/workspace/.pwlibs python3 scripts/shoot_rn.py [base-url-or-file]
기본 base: file:///workspace/work/kbizlab-site
결과: verify/rn-*.png, verify/rn-report.json
"""
import asyncio, json, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "file:///workspace/work/kbizlab-site"
OUT = "verify"
IDS = ["jangwan", "credit", "incorporate", "ip", "welfare", "lab", "venture", "innobiz",
       "mainbiz", "g2b", "military", "social", "parts", "roottech", "iso", "rnd",
       "employ", "insurance", "electric"]

os.makedirs(OUT, exist_ok=True)


def watch(pg, errs):
    pg.on("console", lambda m: errs.append(("console", m.text)) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append(("pageerror", str(e))))
    pg.on("requestfailed", lambda r: errs.append(("requestfailed", r.url[:120])))


async def metrics(pg):
    return await pg.evaluate("""() => {
      const hero = document.querySelector('.hero');
      return {
        vw: innerWidth, vh: innerHeight,
        docH: document.documentElement.scrollHeight,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        heroH: hero ? Math.round(hero.getBoundingClientRect().height) : null,
        heroBottomSlack: hero ? Math.round(innerHeight - hero.getBoundingClientRect().bottom) : null,
        brokenImgs: [...document.images].filter(i => i.naturalWidth === 0 && i.currentSrc).map(i => i.currentSrc),
        h1: document.querySelector('.hero h1') ? getComputedStyle(document.querySelector('.hero h1')).fontSize : null,
      };
    }""")


async def scroll_all(pg):
    h = await pg.evaluate("() => document.body.scrollHeight")
    y = 0
    while y < h:
        y += 650
        await pg.evaluate("(y) => scrollTo(0, y)", y)
        await pg.wait_for_timeout(90)
    await pg.evaluate("() => scrollTo(0, 0)")
    await pg.wait_for_timeout(500)


async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--no-sandbox"])

        # ---------- PC ----------
        ctx = await b.new_context(viewport={"width": 1440, "height": 900}, device_scale_factor=1)
        pg = await ctx.new_page()
        errs = []
        watch(pg, errs)
        await pg.goto(BASE + "/index.html", wait_until="load")
        await pg.wait_for_timeout(1800)
        await scroll_all(pg)
        m = await metrics(pg)
        await pg.screenshot(path=f"{OUT}/rn-pc-hero.png")
        await pg.screenshot(path=f"{OUT}/rn-pc-full.png", full_page=True)

        # hero must occupy exactly the first screen
        m["heroFillsScreen"] = abs(m["heroH"] - m["vh"]) <= 1

        # sections
        for sel, name in [("#about", "about"), ("#services", "services"), ("#items", "items"),
                          ("#process", "process"), ("#ceo", "ceo"), ("#books", "books"),
                          ("#youtube", "youtube"), ("#channels", "channels"),
                          ("#reviews", "reviews"), ("#contact", "contact"),
                          ("footer", "footer")]:
            el = await pg.query_selector(sel)
            if el:
                await el.scroll_into_view_if_needed()
                await pg.wait_for_timeout(250)
                await el.screenshot(path=f"{OUT}/rn-pc-{name}.png")

        # item modal (19 items)
        opened = 0
        for i in IDS:
            await pg.click(f'[data-item="{i}"]')
            await pg.wait_for_timeout(120)
            if await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')"):
                opened += 1
            if i == "welfare":
                await pg.wait_for_timeout(300)
                await pg.screenshot(path=f"{OUT}/rn-pc-modal.png")
            await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(90)
        m["itemsOpened"] = opened

        # chips (18 keyword chips)
        chips = await pg.eval_on_selector_all(".chip", "els => els.length")
        chip_ok = 0
        for k in range(chips):
            await pg.eval_on_selector_all(".chip", "(els,k) => els[k].click()", k)
            await pg.wait_for_timeout(90)
            if await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')"):
                chip_ok += 1
            await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(70)
        m["chips"] = chips
        m["chipsOpened"] = chip_ok

        # reviews expand
        await pg.click(".reviews__more-btn")
        await pg.wait_for_timeout(400)
        m["reviewsExpanded"] = await pg.evaluate("() => getComputedStyle(document.querySelector('.reviews__hidden')).display")
        await pg.locator("#reviews").scroll_into_view_if_needed()
        await pg.screenshot(path=f"{OUT}/rn-pc-reviews-open.png")

        # lightbox
        await pg.click(".shot")
        await pg.wait_for_timeout(500)
        m["lightbox"] = await pg.evaluate("() => document.getElementById('lightbox').classList.contains('is-open')")
        await pg.screenshot(path=f"{OUT}/rn-pc-lightbox.png")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(200)

        # family modal
        await pg.click(".nav__family")
        await pg.wait_for_timeout(400)
        m["familyModal"] = await pg.evaluate("() => document.getElementById('family-modal').classList.contains('is-open')")
        m["familyCards"] = await pg.eval_on_selector_all(".family-card", "els => els.length")
        await pg.screenshot(path=f"{OUT}/rn-pc-family.png")
        await pg.keyboard.press("Escape")

        # scrolled header
        await pg.evaluate("() => scrollTo(0, 900)")
        await pg.wait_for_timeout(500)
        m["headerSolid"] = await pg.evaluate("() => document.querySelector('.site-header').classList.contains('is-solid')")
        await pg.screenshot(path=f"{OUT}/rn-pc-header-scrolled.png", clip={"x": 0, "y": 0, "width": 1440, "height": 90})
        await pg.evaluate("() => scrollTo(0, 0)")

        m["consoleErrors"] = errs
        res["pc"] = m
        await ctx.close()

        # ---------- PC sub pages ----------
        for path, name in [("/education.html", "education"), ("/books.html", "books-page"),
                           ("/privacy.html", "privacy"), ("/members/index.html", "members")]:
            ctx = await b.new_context(viewport={"width": 1440, "height": 900})
            pg = await ctx.new_page()
            errs = []
            watch(pg, errs)
            await pg.goto(BASE + path, wait_until="load")
            await pg.wait_for_timeout(1200)
            await scroll_all(pg)
            info = await metrics(pg)
            info["consoleErrors"] = errs
            await pg.screenshot(path=f"{OUT}/rn-pc-{name}.png", full_page=True)
            res[name] = info
            if name == "members":
                m = await pg.eval_on_selector_all(".tool-card", "els => els.length")
                await pg.click(".tool-card__play")
                await pg.wait_for_timeout(900)
                res["members"]["videoModal"] = await pg.evaluate("() => document.getElementById('video-modal').classList.contains('is-open')")
                await pg.screenshot(path=f"{OUT}/rn-pc-members-video.png")
                await pg.keyboard.press("Escape")
                await pg.wait_for_timeout(300)
                res["members"]["videoStopped"] = await pg.evaluate("() => document.querySelector('.vmodal__frame').innerHTML === ''")
                res["members"]["toolCards"] = m
            await ctx.close()

        # ---------- mobile ----------
        ctx = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2,
                                  is_mobile=True, has_touch=True)
        pg = await ctx.new_page()
        errs = []
        watch(pg, errs)
        await pg.goto(BASE + "/index.html", wait_until="load")
        await pg.wait_for_timeout(1500)
        await scroll_all(pg)
        mm = await metrics(pg)
        await pg.screenshot(path=f"{OUT}/rn-m-hero.png")
        await pg.screenshot(path=f"{OUT}/rn-m-full.png", full_page=True)
        await pg.click(".nav-toggle")
        await pg.wait_for_timeout(400)
        mm["mobileMenu"] = await pg.evaluate("() => document.body.classList.contains('nav-open')")
        await pg.screenshot(path=f"{OUT}/rn-m-menu.png")
        await pg.click(".nav-toggle")
        await pg.wait_for_timeout(300)
        await pg.click('.chip')
        await pg.wait_for_timeout(500)
        mm["mobileModal"] = await pg.evaluate("() => document.getElementById('item-modal').classList.contains('is-open')")
        await pg.screenshot(path=f"{OUT}/rn-m-modal.png")
        await pg.keyboard.press("Escape")
        mm["consoleErrors"] = errs
        res["mobile"] = mm
        await ctx.close()

        # ---------- other widths for overflow ----------
        widths = {}
        for w, h in [(1280, 800), (1024, 768), (768, 1024), (360, 780)]:
            ctx = await b.new_context(viewport={"width": w, "height": h})
            pg = await ctx.new_page()
            await pg.goto(BASE + "/index.html", wait_until="load")
            await pg.wait_for_timeout(800)
            widths[f"{w}x{h}"] = await pg.evaluate(
                "() => document.documentElement.scrollWidth - document.documentElement.clientWidth")
            if w in (1280, 360):
                await pg.screenshot(path=f"{OUT}/rn-{w}-hero.png")
            await ctx.close()
        res["overflowByWidth"] = widths

        await b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))
    open(f"{OUT}/rn-report.json", "w", encoding="utf-8").write(json.dumps(res, ensure_ascii=False, indent=1))


asyncio.run(main())
