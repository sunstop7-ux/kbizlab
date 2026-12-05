"""홈 저서 섹션 최종 스크린샷 — 지연 로딩 이미지를 모두 불러온 뒤 좌표를 다시 재서 캡처한다.

사용법: python3 scripts/shoot_books_row.py [base_url]
"""
import asyncio, os, sys
from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "https://kbizlab.co.kr"
OUT = "shots"
os.makedirs(OUT, exist_ok=True)


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, w, h in (("1440", 1440, 900), ("768", 768, 1024), ("390", 390, 844)):
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
            pg = await ctx.new_page()
            await pg.goto(BASE + "/", wait_until="load")
            # 지연 로딩 이미지를 모두 불러와 레이아웃을 확정한다
            total = await pg.evaluate("() => document.body.scrollHeight")
            y = 0
            while y < total:
                y += 600
                await pg.evaluate("(v) => window.scrollTo(0, v)", y)
                await pg.wait_for_timeout(120)
                total = await pg.evaluate("() => document.body.scrollHeight")
            await pg.wait_for_timeout(700)
            await pg.evaluate("() => { const c = document.querySelector('[data-lecture-close]'); if (c) c.click(); }")
            await pg.wait_for_timeout(500)
            box = await pg.evaluate("""() => {
              const head = document.querySelector('#books .section-head');
              const grid = document.querySelector('#books .books__grid');
              const a = head.getBoundingClientRect(), b = grid.getBoundingClientRect();
              const top = a.top + window.scrollY, bottom = b.bottom + window.scrollY;
              return {top, bottom, h: bottom - top};
            }""")
            await pg.evaluate("(t) => window.scrollTo(0, t)", max(0, box["top"] - 96))
            await pg.wait_for_timeout(500)
            await pg.screenshot(path=f"{OUT}/books-section-{name}.png")
            await pg.screenshot(
                path=f"{OUT}/books-section-{name}-crop.png", full_page=True,
                clip={"x": 0, "y": max(0, box["top"] - 96), "width": w,
                      "height": box["h"] + 120},
            )
            print(name, round(box["h"]))
            await ctx.close()
        await b.close()


asyncio.run(main())
