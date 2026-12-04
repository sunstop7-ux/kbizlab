"""12/17 서울특강 팝업 검수 — 데스크톱·모바일 노출·겹침·닫기·라이트박스·종료일.

사용법:
  python3 scripts/verify_lecture_popup.py http://localhost:8811 local
  python3 scripts/verify_lecture_popup.py https://kbizlab.co.kr live
"""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..", "..", "downloads"))
os.makedirs(OUT, exist_ok=True)

ROUND = {"desktop": {"width": 1440, "height": 900}, "mobile": {"width": 390, "height": 844}}


async def open_home(ctx):
    pg = await ctx.new_page()
    errors = []
    pg.on("console", lambda m: errors.append(("console", m.text)) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(("pageerror", str(e))))
    pg.on("requestfailed", lambda r: errors.append(("requestfailed", r.url)))
    await pg.goto(BASE + "/?v=popup-" + TAG, wait_until="networkidle")
    return pg, errors


async def measure(pg):
    return await pg.evaluate(
        """() => {
        const pop = document.getElementById('lecture-pop');
        if (!pop) return {exists: false};
        const open = pop.classList.contains('is-open') && !pop.hidden;
        const r = pop.getBoundingClientRect();
        const vis = getComputedStyle(pop).visibility;
        const heroH1 = document.querySelector('.hero h1');
        const heroLead = document.querySelector('.hero__lead');
        const heroBtn = document.querySelector('.hero__actions .btn');
        const ib = (el) => el ? el.getBoundingClientRect().toJSON() : null;
        const overlap = (a, b) => a && b && !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);
        const pr = {left:r.left, top:r.top, right:r.right, bottom:r.bottom, width:r.width, height:r.height};
        // 버튼이 실제로 눌리는지(다른 요소에 가리지 않는지) 확인
        const cta = pop.querySelector('.btn--gold');
        const cr = cta ? cta.getBoundingClientRect() : null;
        const hit = cr ? document.elementFromPoint(cr.left + cr.width/2, cr.top + cr.height/2) : null;
        return {
            exists: true, open: open, visibility: vis, rect: pr,
            scrollWidth: pop.scrollWidth, clientWidth: pop.clientWidth,
            scrollHeight: pop.scrollHeight, clientHeight: pop.clientHeight,
            overlapsH1: overlap(pr, ib(heroH1)),
            overlapsLead: overlap(pr, ib(heroLead)),
            overlapsHeroCta: overlap(pr, ib(heroBtn)),
            ctaHittable: !!(hit && cta && (hit === cta || cta.contains(hit))),
            ctaHitTag: hit ? (hit.tagName + '.' + (hit.className || '')) : null
        };
    }"""
    )


async def run_viewport(browser, name, size):
    ctx = await browser.new_context(viewport=size, device_scale_factor=2, locale="ko-KR")
    pg, errors = await open_home(ctx)
    before = await measure(pg)
    await pg.wait_for_timeout(1800)
    shown = await measure(pg)
    shot = os.path.abspath(os.path.join(OUT, f"2026-12-17_팝업_{name}_{TAG}.png"))
    await pg.screenshot(path=shot)
    result = {"before": before, "after": shown, "shot": shot, "errors": errors}

    # 라이트박스(포스터 보기)
    if shown.get("open"):
        await pg.click("#lecture-pop .btn--gold")
        await pg.wait_for_timeout(600)
        result["viewer"] = await pg.evaluate(
            """() => { const v = document.getElementById('lecture-viewer');
            const s = v.querySelector('.lecture-viewer__scroll');
            const img = v.querySelector('img');
            const r = img.getBoundingClientRect();
            return {open: v.classList.contains('is-open'), imgW: Math.round(r.width), imgH: Math.round(r.height),
                    imgLoaded: img.complete && img.naturalWidth > 0,
                    scrollable: s.scrollHeight > s.clientHeight + 2,
                    bodyLocked: document.body.style.overflow === 'hidden'}; }"""
        )
        vshot = os.path.abspath(os.path.join(OUT, f"2026-12-17_팝업_포스터보기_{name}_{TAG}.png"))
        await pg.screenshot(path=vshot)
        result["viewer_shot"] = vshot
        # 확대 보기 — 스크롤이 실제로 되는지
        await pg.click("[data-lecture-viewer-zoom]")
        await pg.wait_for_timeout(400)
        result["viewer_zoom"] = await pg.evaluate(
            """() => { const v = document.getElementById('lecture-viewer');
            const s = v.querySelector('.lecture-viewer__scroll'); const img = v.querySelector('img');
            const r = img.getBoundingClientRect();
            return {zoomed: v.classList.contains('is-zoom'), imgW: Math.round(r.width), imgH: Math.round(r.height),
                    scrollV: s.scrollHeight - s.clientHeight, scrollH: s.scrollWidth - s.clientWidth}; }"""
        )
        zshot = os.path.abspath(os.path.join(OUT, f"2026-12-17_팝업_포스터확대_{name}_{TAG}.png"))
        await pg.screenshot(path=zshot)
        result["viewer_zoom_shot"] = zshot
        await pg.keyboard.press("Escape")
        await pg.wait_for_timeout(400)
        result["viewer_after_esc"] = await pg.evaluate(
            "() => document.getElementById('lecture-viewer').classList.contains('is-open')"
        )

    # 오늘 하루 보지 않기 → 닫기 → 새로고침
    if shown.get("open"):
        await pg.check("[data-lecture-today]")
        await pg.click("[data-lecture-close]")
        await pg.wait_for_timeout(500)
        result["after_close"] = await measure(pg)
        result["stored"] = await pg.evaluate(
            "() => { try { return localStorage.getItem('kbz.lecture.hiddenOn'); } catch (e) { return 'blocked'; } }"
        )
        await pg.reload(wait_until="networkidle")
        await pg.wait_for_timeout(1900)
        result["after_reload"] = await measure(pg)
        await pg.evaluate("() => { try { localStorage.removeItem('kbz.lecture.hiddenOn'); } catch (e) {} }")

    await ctx.close()
    return result


async def run_end_date(browser):
    """종료일(2026-12-18 00:00 KST) 이후에는 뜨지 않는지 — 시계만 앞으로 돌려 확인한다."""
    ctx = await browser.new_context(viewport=ROUND["desktop"], locale="ko-KR")
    future = 1797600000000  # 2026-12-18 12:00 KST 부근
    await ctx.add_init_script("(() => { const t = %d; Date.now = () => t; })();" % future)
    pg, errors = await open_home(ctx)
    await pg.wait_for_timeout(1900)
    out = await pg.evaluate(
        """() => { const p = document.getElementById('lecture-pop');
        return {exists: !!p, open: p ? p.classList.contains('is-open') : null, hidden: p ? p.hidden : null}; }"""
    )
    await ctx.close()
    return {"after_end": out, "errors": errors}


async def run_regression(browser):
    """다른 페이지 회귀 확인 — 팝업이 없고 첫 화면 링크가 살아 있는지."""
    ctx = await browser.new_context(viewport=ROUND["desktop"], locale="ko-KR")
    out = {}
    for path in ["/education.html", "/books.html", "/privacy.html", "/members/"]:
        pg = await ctx.new_page()
        bad = []
        pg.on("pageerror", lambda e: bad.append(str(e)))
        resp = await pg.goto(BASE + path + "?v=popup-" + TAG, wait_until="networkidle")
        out[path] = {
            "status": resp.status if resp else None,
            "hasPopup": await pg.evaluate("() => !!document.getElementById('lecture-pop')"),
            "overflow": await pg.evaluate("() => document.documentElement.scrollWidth - document.documentElement.clientWidth"),
            "errors": bad,
        }
        await pg.close()
    pg = await ctx.new_page()
    await pg.goto(BASE + "/?v=popup-" + TAG, wait_until="networkidle")
    await pg.wait_for_timeout(1700)
    out["home_links"] = await pg.evaluate(
        """() => ['#about','#services','#items','#process','#ceo','#books','#reviews'].map(h => ({h, ok: !!document.querySelector('a[href="'+h+'"]')}))
        .concat([{h:'members', ok: !!document.querySelector('a[href="members/"]')}])"""
    )
    await ctx.close()
    return out


async def run_extras(browser):
    """포커스·키보드·설치형 앱 안내와의 자리 경합."""
    ctx = await browser.new_context(viewport=ROUND["desktop"], locale="ko-KR")
    pg, errors = await open_home(ctx)
    await pg.wait_for_timeout(1800)
    out = {}
    out["focus_on_open"] = await pg.evaluate("() => document.activeElement.id || document.activeElement.tagName")
    await pg.keyboard.press("Tab")
    out["tab_inside"] = await pg.evaluate("() => !!document.activeElement.closest('#lecture-pop')")
    out["aria"] = await pg.evaluate(
        """() => { const p = document.getElementById('lecture-pop');
        return {role: p.getAttribute('role'), label: p.getAttribute('aria-label'),
                ariaHidden: p.getAttribute('aria-hidden'), end: p.getAttribute('data-end')}; }"""
    )
    # 설치형 앱 안내가 같이 뜨는 경우 → 특강 팝업이 떠 있는 동안은 숨겨지는지
    await pg.evaluate(
        """() => { const c = document.getElementById('pwa-card'); c.hidden = false; c.classList.add('is-open'); }"""
    )
    await pg.wait_for_timeout(400)
    out["pwa_hidden_while_popup"] = await pg.evaluate(
        "() => getComputedStyle(document.getElementById('pwa-card')).visibility"
    )
    pshot = os.path.abspath(os.path.join(OUT, f"2026-12-17_팝업_앱안내겹침_데스크톱_{TAG}.png"))
    await pg.screenshot(path=pshot)
    out["pwa_overlap_shot"] = pshot
    await pg.click("[data-lecture-close]")
    await pg.wait_for_timeout(600)
    out["pwa_after_popup"] = await pg.evaluate(
        "() => getComputedStyle(document.getElementById('pwa-card')).visibility"
    )
    out["focus_after_close"] = await pg.evaluate("() => document.activeElement.id || document.activeElement.tagName")
    out["errors"] = errors
    await ctx.close()
    return out


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        result = {
            "base": BASE,
            "desktop": await run_viewport(browser, "데스크톱", ROUND["desktop"]),
            "mobile": await run_viewport(browser, "모바일", ROUND["mobile"]),
            "end_date": await run_end_date(browser),
            "extras": await run_extras(browser),
            "regression": await run_regression(browser),
        }
        await browser.close()
    print(json.dumps(result, ensure_ascii=False, indent=1))


asyncio.run(main())
