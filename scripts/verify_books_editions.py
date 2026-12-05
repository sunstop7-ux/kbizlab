"""저서 갤러리(판별 표지·배지·확대 레이어·13권 배치) 검증.

사용법: python3 scripts/verify_books_editions.py <base> <tag>
  예) python3 scripts/verify_books_editions.py http://127.0.0.1:8811 local
      python3 scripts/verify_books_editions.py https://kbizlab.co.kr live
산출물: shots/books13-<tag>-report.json, shots/books13-<tag>-*.png
"""
import asyncio
import json
import sys
import time

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"
TAG = sys.argv[2] if len(sys.argv) > 2 else "local"
OUT = "shots"


async def cards_info(pg):
    return await pg.evaluate("""() => Array.from(document.querySelectorAll('.shelf-card')).map(c => {
        const img = c.querySelector('.shelf-card__img');
        const r = c.getBoundingClientRect();
        return {
            id: c.id,
            title: (c.querySelector('.shelf-card__title') || {}).textContent || '',
            fmts: Array.from(c.querySelectorAll('.shelf-card__fmt .fmt')).map(f => f.textContent.trim()),
            cover: img ? img.getAttribute('src') : null,
            natural: img ? img.naturalWidth : 0,
            links: Array.from(c.querySelectorAll('.shelf-card__links a')).map(a => a.getAttribute('href')),
            wide: c.classList.contains('shelf-card--wide'),
            w: Math.round(r.width),
            x: Math.round(r.x)
        };
    })""")


async def overflow(pg):
    return await pg.evaluate("""() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
        over: document.documentElement.scrollWidth - document.documentElement.clientWidth
    })""")


async def main():
    report = {"base": BASE, "viewports": {}, "zoom": {}, "console": [], "errors": []}
    async with async_playwright() as p:
        browser = await p.chromium.launch()
        for width, height, name in ((1440, 950, "1440"), (768, 1024, "768"), (390, 844, "390")):
            ctx = await browser.new_context(viewport={"width": width, "height": height})
            pg = await ctx.new_page()
            pg.on("console", lambda m: report["console"].append((m.type, m.text)) if m.type == "error" else None)
            pg.on("pageerror", lambda e: report["errors"].append(str(e)))
            url = BASE + "/books.html" + ("" if BASE.startswith("file://") else "?v=" + str(int(time.time())))
            resp = None
            for _ in range(3):
                try:
                    resp = await pg.goto(url, wait_until="load", timeout=45000)
                    break
                except Exception as exc:  # noqa: BLE001
                    report["errors"].append("goto: " + str(exc)[:120])
                    await pg.wait_for_timeout(2000)
            await pg.wait_for_timeout(700)
            # lazy 이미지까지 모두 로드되도록 끝까지 스크롤
            await pg.evaluate("""async () => {
                const step = window.innerHeight * 0.8;
                for (let y = 0; y < document.body.scrollHeight; y += step) {
                    window.scrollTo(0, y);
                    await new Promise(r => setTimeout(r, 120));
                }
                window.scrollTo(0, 0);
                await new Promise(r => setTimeout(r, 500));
            }""")
            cards = await cards_info(pg)
            ov = await overflow(pg)
            shot = f"{OUT}/books13-{TAG}-{name}.png"
            await pg.screenshot(path=shot, full_page=True)
            report["viewports"][name] = {
                "status": resp.status if resp else None,
                "cards": len(cards),
                "covers_loaded": sum(1 for c in cards if c["natural"] > 0),
                "scroll": ov,
                "last_card": cards[-1] if cards else None,
                "fmt_map": {c["id"]: c["fmts"] for c in cards},
                "shot": shot,
            }
            if name == "1440":
                report["cards_1440"] = cards
                # 13번 카드(마지막) 확대 레이어
                await pg.locator("#book-13 .shelf-card__zoom").click()
                await pg.wait_for_timeout(450)
                report["zoom"]["book13"] = await pg.evaluate("""() => {
                    const b = document.getElementById('cover-zoom');
                    return {
                        open: b.classList.contains('is-open'),
                        src: b.querySelector('img').getAttribute('src'),
                        natural: b.querySelector('img').naturalWidth,
                        title: b.querySelector('h3').textContent,
                        sub: b.querySelector('.cover-zoom__sub').textContent,
                        editions: Array.from(b.querySelectorAll('.edition')).map(e => ({
                            fmt: (e.querySelector('.edition__fmt') || {}).textContent || '',
                            meta: (e.querySelector('.edition__meta') || {}).textContent || '',
                            img: e.querySelector('img') ? e.querySelector('img').getAttribute('src') : null,
                            imgOk: e.querySelector('img') ? e.querySelector('img').naturalWidth > 0 : false,
                            buy: e.querySelector('.edition__buy') ? [e.querySelector('.edition__buy').textContent, e.querySelector('.edition__buy').href] : null
                        }))
                    };
                }""")
                await pg.screenshot(path=f"{OUT}/books13-{TAG}-13-zoom.png")
                await pg.keyboard.press("Escape")
                await pg.wait_for_timeout(300)
                # 1번 카드(두 판) 확대 레이어
                await pg.locator("#book-01 .shelf-card__zoom").click()
                await pg.wait_for_timeout(450)
                report["zoom"]["book01"] = await pg.evaluate("""() => {
                    const b = document.getElementById('cover-zoom');
                    return {
                        open: b.classList.contains('is-open'),
                        editions: Array.from(b.querySelectorAll('.edition')).map(e => ({
                            fmt: (e.querySelector('.edition__fmt') || {}).textContent || '',
                            meta: (e.querySelector('.edition__meta') || {}).textContent || '',
                            img: e.querySelector('img') ? e.querySelector('img').getAttribute('src') : null,
                            imgOk: e.querySelector('img') ? e.querySelector('img').naturalWidth > 0 : false,
                            buy: e.querySelector('.edition__buy') ? [e.querySelector('.edition__buy').textContent, e.querySelector('.edition__buy').href] : null
                        })),
                        bodyOverflow: document.body.style.overflow
                    };
                }""")
                await pg.screenshot(path=f"{OUT}/books13-{TAG}-01-zoom.png")
                await pg.keyboard.press("Escape")
                await pg.wait_for_timeout(300)
                report["zoom"]["esc_closed"] = await pg.evaluate(
                    "() => !document.getElementById('cover-zoom').classList.contains('is-open')")
                # 갤러리 영역 캡처(13번 가로형 카드 확인용)
                el = pg.locator(".books-shelf")
                await el.scroll_into_view_if_needed()
                await pg.wait_for_timeout(300)
                await el.screenshot(path=f"{OUT}/books13-{TAG}-shelf.png")
            await ctx.close()
        await browser.close()

    with open(f"{OUT}/books13-{TAG}-report.json", "w", encoding="utf-8") as fh:
        json.dump(report, fh, ensure_ascii=False, indent=1)

    v = report["viewports"]
    print("cards:", {k: x["cards"] for k, x in v.items()},
          "covers:", {k: x["covers_loaded"] for k, x in v.items()},
          "overflow:", {k: x["scroll"]["over"] for k, x in v.items()},
          "console_errors:", len(report["console"]), "pageerrors:", len(report["errors"]))
    z = report["zoom"]
    print("book13 zoom editions:", len(z.get("book13", {}).get("editions", [])),
          "| book01 editions:", len(z.get("book01", {}).get("editions", [])),
          "| esc_closed:", z.get("esc_closed"))


asyncio.run(main())
