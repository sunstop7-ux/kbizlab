"""패밀리 사이트 창 — 8시마켓 2종(05·06) 추가 검수.

사용:
  python3 scripts/verify_family_8si.py <base_url> <out_dir> <tag>

로컬:  python3 scripts/verify_family_8si.py http://localhost:8815 verify local8si
라이브: python3 scripts/verify_family_8si.py https://kbizlab.co.kr verify live
"""
import asyncio, json, sys
from playwright.async_api import async_playwright

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8815").rstrip("/")
OUT = sys.argv[2] if len(sys.argv) > 2 else "verify"
TAG = sys.argv[3] if len(sys.argv) > 3 else "local"

EXPECT_HREF = [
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
  const panel = m.querySelector('.family-modal__panel');
  const body = m.querySelector('.family-modal__body');
  return {
    open: m.classList.contains('is-open'),
    ariaHidden: m.getAttribute('aria-hidden'),
    cards: cards.length,
    hrefs: cards.map(c => c.getAttribute('href')),
    targets: cards.map(c => c.getAttribute('target')),
    rels: cards.map(c => c.getAttribute('rel')),
    nums: cards.map(c => c.querySelector('.family-card__no').textContent.trim()),
    names: cards.map(c => c.querySelector('h3').textContent.trim()),
    descs: cards.map(c => c.querySelector('p').textContent.trim()),
    urls: cards.map(c => c.querySelector('.family-card__url').textContent.trim()),
    ctas: cards.map(c => c.querySelector('.family-card__cta').textContent.trim()),
    cardBoxes: cards.map(c => { const r = c.getBoundingClientRect(); return {x: Math.round(r.x), w: Math.round(r.width), h: Math.round(r.height)}; }),
    titleLines: cards.map(c => {
      const h = c.querySelector('h3'); const r = h.getBoundingClientRect();
      const lh = parseFloat(getComputedStyle(h).lineHeight) || 1;
      return Math.round(r.height / lh);
    }),
    titleFont: cards.map(c => getComputedStyle(c.querySelector('h3')).fontFamily),
    titleOverflowX: cards.map(c => { const h = c.querySelector('h3'); return Math.max(0, h.scrollWidth - h.clientWidth); }),
    urlOverflowX: cards.map(c => { const u = c.querySelector('.family-card__url'); return Math.max(0, u.scrollWidth - u.clientWidth); }),
    cardOverflowX: cards.map(c => Math.max(0, c.scrollWidth - c.clientWidth)),
    panelOverflowX: Math.max(0, panel.scrollWidth - panel.clientWidth),
    bodyScrollW: Math.max(0, body.scrollWidth - body.clientWidth),
    panelBox: (() => { const r = panel.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top)}; })(),
    panelRadius: getComputedStyle(panel).borderRadius,
    lead: m.querySelector('.family-modal__lead').textContent.trim(),
    footerText: (document.querySelector('.footer__family-text p:last-child') || {textContent: ''}).textContent.trim(),
    mobileSub: (document.querySelector('.mobile-menu__family small') || {textContent: ''}).textContent.trim(),
    bodyOverflow: document.body.style.overflow,
    triggers: document.querySelectorAll('[data-family-open]').length,
  };
}"""


async def open_from_footer(pg):
    await pg.evaluate("() => {document.documentElement.style.scrollBehavior='auto'; window.scrollTo(0, document.body.scrollHeight);}")
    await pg.wait_for_timeout(700)
    await pg.click(".footer__family [data-family-open]")
    await pg.wait_for_timeout(600)


async def scroll_cards_into_view(pg):
    return await pg.evaluate("""() => {
        const body = document.querySelector('.family-modal__body');
        const c5 = document.querySelectorAll('.family-card')[4];
        body.scrollTop = c5.offsetTop - 12;
        return body.scrollTop;
    }""")


async def run():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch()

        # ---------------- PC 1440 ----------------
        ctx = await b.new_context(viewport={"width": 1440, "height": 950})
        pg = await ctx.new_page()
        errs = []
        pg.on("console", lambda m: errs.append(m.type + ": " + m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append("pageerror: " + str(e)))
        await pg.goto(BASE + "/", wait_until="networkidle")
        await pg.wait_for_timeout(400)

        # 상단 메뉴 버튼에서 열기(트리거 확인)
        await pg.click(".nav__family")
        await pg.wait_for_timeout(600)
        nav_open = await pg.evaluate("() => document.getElementById('family-modal').classList.contains('is-open')")
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(300)

        await open_from_footer(pg)
        s = await collect(pg)
        await pg.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-top.png")
        await scroll_cards_into_view(pg)
        await pg.wait_for_timeout(400)
        await pg.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-0506.png")
        await pg.hover(".family-card:nth-child(5)")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-hover05.png")
        await pg.hover(".family-card:nth-child(6)")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-hover06.png")
        card5 = await pg.query_selector(".family-card:nth-child(5)")
        await card5.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-card05.png")
        card6 = await pg.query_selector(".family-card:nth-child(6)")
        await card6.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-pc-card06.png")

        # 06 카드 링크가 실제로 새 탭을 여는지(주소만 확인, 페이지 내용은 curl 로 별도 확인)
        popup_url = None
        try:
            async with ctx.expect_page(timeout=6000) as newp:
                await pg.click(".family-card:nth-child(6)")
            np = await newp.value
            await np.wait_for_load_state("domcontentloaded", timeout=20000)
            popup_url = np.url
            await np.close()
        except Exception as e:
            popup_url = "popup_error: " + str(e)[:120]
        await pg.wait_for_timeout(300)
        still_open = await pg.evaluate("() => document.getElementById('family-modal').classList.contains('is-open')")

        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(300)
        res["pc"] = {"navOpen": nav_open, "state": s, "card6Popup": popup_url,
                     "modalStillOpenAfterClick": still_open,
                     "docOverflowX": await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                     "consoleErrors": errs}

        # 하위 페이지
        sub = {}
        for page in ["education.html", "books.html", "privacy.html", "members/"]:
            await pg.goto(BASE + "/" + page, wait_until="networkidle")
            await open_from_footer(pg)
            sub[page] = await pg.evaluate("""() => ({
                cards: document.querySelectorAll('.family-card').length,
                hrefs6: document.querySelectorAll('.family-card')[5] ? document.querySelectorAll('.family-card')[5].getAttribute('href') : null,
                open: document.getElementById('family-modal').classList.contains('is-open'),
                docOverflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth
            })""")
        res["subpages"] = sub

        # 중간 폭(그리드 2열 구간) 오버플로
        widths = {}
        for w in [768, 1024, 1081, 1280]:
            c2 = await b.new_context(viewport={"width": w, "height": 900})
            p2 = await c2.new_page()
            await p2.goto(BASE + "/", wait_until="networkidle")
            await open_from_footer(p2)
            widths[w] = await p2.evaluate("""() => {
                const b = document.querySelector('.family-modal__body');
                const p = document.querySelector('.family-modal__panel');
                return {doc: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                        panel: Math.max(0, p.scrollWidth - p.clientWidth),
                        body: Math.max(0, b.scrollWidth - b.clientWidth),
                        cols: getComputedStyle(document.querySelector('.family-grid')).gridTemplateColumns};
            }""")
            await c2.close()
        res["by_width"] = widths
        await ctx.close()

        # ---------------- Mobile 390 ----------------
        m = await b.new_context(viewport={"width": 390, "height": 844}, device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await m.new_page()
        merrs = []
        mp.on("console", lambda ms: merrs.append(ms.type + ": " + ms.text) if ms.type == "error" else None)
        mp.on("pageerror", lambda e: merrs.append("pageerror: " + str(e)))
        await mp.goto(BASE + "/", wait_until="networkidle")
        await mp.wait_for_timeout(400)
        await mp.tap(".nav-toggle")
        await mp.wait_for_timeout(450)
        await mp.tap(".mobile-menu__family")
        await mp.wait_for_timeout(650)
        ms = await collect(mp)
        await mp.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-mobile-top.png")
        await scroll_cards_into_view(mp)
        await mp.wait_for_timeout(350)
        await mp.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-mobile-0506.png")
        await scroll_cards_into_view(mp)
        await mp.evaluate("() => { const b=document.querySelector('.family-modal__body'); b.scrollTop = b.scrollTop + 260; }")
        await mp.wait_for_timeout(350)
        await mp.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-mobile-06.png")
        await mp.tap(".family-modal .modal__close")
        await mp.wait_for_timeout(400)
        res["mobile390"] = {"state": ms,
                            "docOverflowX": await mp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                            "consoleErrors": merrs}
        await m.close()

        # ---------------- Mobile 360 ----------------
        s3 = await b.new_context(viewport={"width": 360, "height": 780}, device_scale_factor=2, is_mobile=True, has_touch=True)
        sp = await s3.new_page()
        serrs = []
        sp.on("pageerror", lambda e: serrs.append(str(e)))
        await sp.goto(BASE + "/", wait_until="networkidle")
        await open_from_footer(sp)
        s360 = await collect(sp)
        await scroll_cards_into_view(sp)
        await sp.wait_for_timeout(350)
        await sp.screenshot(path=f"{OUT}/family-modal-8si-{TAG}-mobile360-0506.png")
        res["mobile360"] = {"state": s360,
                            "docOverflowX": await sp.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
                            "consoleErrors": serrs}
        await s3.close()
        await b.close()

    # ---- 판정 ----
    def checks_of(s):
        return {
            "cards6": s["cards"] == 6,
            "nums": s["nums"] == ["01", "02", "03", "04", "05", "06"],
            "hrefs": s["hrefs"] == EXPECT_HREF,
            "targets_blank": all(t == "_blank" for t in s["targets"]),
            "rel_ok": all("noopener" in r and "noreferrer" in r for r in s["rels"]),
            "cta": all(c.startswith("바로가기") for c in s["ctas"]),
            "url_labels": s["urls"][4:] == ["8si-market.vercel.app", "site-f8twu.site.aiapp.help"],
            "no_title_overflow": all(v == 0 for v in s["titleOverflowX"]),
            "no_url_overflow": all(v == 0 for v in s["urlOverflowX"]),
            "no_card_overflow": all(v == 0 for v in s["cardOverflowX"]),
            "no_panel_overflow": s["panelOverflowX"] == 0,
            "no_body_overflow": s["bodyScrollW"] == 0,
            "serif_titles": all("Noto Serif KR" in f for f in s["titleFont"]),
        }

    pc = res["pc"]["state"]
    res["checks_pc"] = checks_of(pc)
    res["checks_pc"].update({
        "nav_opens": res["pc"]["navOpen"],
        "footer_strip_text_8si": "8시마켓" in pc["footerText"],
        "lead_mentions_8si": "8시마켓" in pc["lead"],
        "mobile_sub_mentions_8si": "8시마켓" in pc["mobileSub"],
        "card6_click_opens_popup": isinstance(res["pc"]["card6Popup"], str) and res["pc"]["card6Popup"].startswith("https://site-f8twu.site.aiapp.help"),
        "modal_stays_open_after_click": res["pc"]["modalStillOpenAfterClick"],
        "no_doc_overflow_pc": res["pc"]["docOverflowX"] == 0,
        "no_console_errors_pc": len(res["pc"]["consoleErrors"]) == 0,
        "subpages_all_6": all(v["cards"] == 6 and v["open"] and v["hrefs6"] == EXPECT_HREF[5] and v["docOverflowX"] == 0 for v in res["subpages"].values()),
        "no_overflow_by_width": all(v["doc"] == 0 and v["panel"] == 0 and v["body"] == 0 for v in res["by_width"].values()),
    })
    res["checks_mobile"] = checks_of(res["mobile390"]["state"])
    res["checks_mobile"].update({
        "no_doc_overflow": res["mobile390"]["docOverflowX"] == 0,
        "no_console_errors": len(res["mobile390"]["consoleErrors"]) == 0,
        "opened_from_menu": res["mobile390"]["state"]["open"],
    })
    res["checks_mobile360"] = checks_of(res["mobile360"]["state"])
    res["checks_mobile360"]["no_doc_overflow"] = res["mobile360"]["docOverflowX"] == 0
    failed = []
    for k in ("checks_pc", "checks_mobile", "checks_mobile360"):
        failed += [f"{k}.{n}" for n, v in res[k].items() if not v]
    res["failed"] = failed
    print(json.dumps(res, ensure_ascii=False, indent=1))


async def collect(pg):
    return await pg.evaluate(STATE_JS)


asyncio.run(run())
