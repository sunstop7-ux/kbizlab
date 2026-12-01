import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8812"
OUT = "verify"
CHIPS = ["svc-incorporate","svc-shareholders","svc-control","svc-finance-diagnosis","svc-loan-to-shareholder",
         "svc-credit-rating","svc-policy-fund","svc-investment","svc-funding-plan","svc-venture-innobiz",
         "svc-research-lab","svc-iso","svc-succession-scenario","svc-gift-exception","svc-family-deduction",
         "svc-ceo-lecture","svc-consultant-course","svc-custom-training"]

async def check_page(pg, label, results):
    errs = []
    pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
    await pg.goto(BASE + "/", wait_until="networkidle")
    await pg.wait_for_timeout(500)
    # reveal service section
    await pg.evaluate("() => document.querySelector('#services').scrollIntoView({block:'start'})")
    await pg.wait_for_timeout(900)

    chip_count = await pg.evaluate("() => document.querySelectorAll('#services .chip').length")
    cursor = await pg.evaluate("() => getComputedStyle(document.querySelector('#services .chip')).cursor")
    hits = []
    for cid in CHIPS:
        await pg.evaluate("(id) => document.querySelector('#services .chip[data-item=\"'+id+'\"]').click()", cid) if False else None
        sel = f'#services .chip[data-item="{cid}"]'
        await pg.click(sel)
        await pg.wait_for_timeout(220)
        data = await pg.evaluate("""(id) => {
          const m = document.getElementById('item-modal');
          const title = m.querySelector('.modal__title').textContent.trim();
          const kick = m.querySelector('.modal__kicker').textContent.trim();
          const body = m.querySelector('.modal__body');
          return {open: m.classList.contains('is-open'), title, kick,
                  blocks: body.querySelectorAll('.mblock').length,
                  qa: body.querySelectorAll('.qa__item').length,
                  points: body.querySelectorAll('.points li').length,
                  care: body.querySelectorAll('.care li').length,
                  links: body.querySelectorAll('.mlink a').length,
                  chars: body.innerText.trim().length,
                  overflow: m.querySelector('.modal__panel').scrollWidth - m.querySelector('.modal__panel').clientWidth,
                  hash: location.hash};
        }""", cid)
        data["id"] = cid
        hits.append(data)
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(120)
    results[label] = {
        "chip_count": chip_count,
        "cursor": cursor,
        "overflow_px": await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
        "console_errors": errs,
        "chips": hits,
    }

async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()
        # ---------- desktop 1440
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        await check_page(pg, "pc", res)
        await pg.evaluate("() => document.querySelector('#services').scrollIntoView({block:'start'})")
        await pg.wait_for_timeout(700)
        await pg.screenshot(path=f"{OUT}/pc-service-chips.png")
        grid = await pg.query_selector(".service-grid")
        if grid:
            await grid.screenshot(path=f"{OUT}/pc-service-grid.png")
        # chip hover
        await pg.hover('#services .chip[data-item="svc-loan-to-shareholder"]')
        await pg.wait_for_timeout(400)
        card = await pg.query_selector('.service-card:nth-child(2)')
        await card.screenshot(path=f"{OUT}/pc-service-chip-hover.png")
        # open a chip modal
        await pg.click('#services .chip[data-item="svc-loan-to-shareholder"]')
        await pg.wait_for_timeout(600)
        await pg.screenshot(path=f"{OUT}/pc-service-chip-modal.png")
        await pg.keyboard.press("Escape")
        # open succession chip modal (long content, scroll)
        await pg.click('#services .chip[data-item="svc-succession-scenario"]')
        await pg.wait_for_timeout(500)
        await pg.evaluate("() => { const b=document.querySelector('.modal__body'); b.scrollTop=b.scrollHeight; }")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/pc-service-chip-modal-bottom.png")
        await pg.keyboard.press("Escape")
        await ctx.close()

        # ---------- mobile 390
        m = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page()
        await check_page(mp, "mobile", res)
        await mp.evaluate("() => document.querySelector('#services').scrollIntoView({block:'start'})")
        await mp.wait_for_timeout(700)
        await mp.screenshot(path=f"{OUT}/mobile-service-chips.png")
        card = await mp.query_selector('.service-card:nth-child(5)')
        if card:
            await card.screenshot(path=f"{OUT}/mobile-service-card-05.png")
        await mp.tap('#services .chip[data-item="svc-gift-exception"]')
        await mp.wait_for_timeout(700)
        await mp.screenshot(path=f"{OUT}/mobile-service-chip-modal.png")
        res["mobile"]["modal_overflow"] = await mp.evaluate("""() => {
            const p = document.querySelector('.modal__panel');
            return p.scrollWidth - p.clientWidth;
        }""")
        await m.close()
        await b.close()
    print(json.dumps(res, ensure_ascii=False, indent=1))

asyncio.run(main())
