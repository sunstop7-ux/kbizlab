#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""테마 전환 검증용 스크린샷 — PC 1440x900 / 모바일 390x844, 5개 페이지.

사용법: python3 scripts/shoot_theme.py http://127.0.0.1:8811 verify/light
"""
import asyncio
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"
PREFIX = sys.argv[2] if len(sys.argv) > 2 else "verify/theme"

PAGES = [
    ("home", "/"),
    ("education", "/education.html"),
    ("books", "/books.html"),
    ("privacy", "/privacy.html"),
    ("members", "/members/"),
]

VIEWPORTS = [("pc", 1440, 900), ("mobile", 390, 844)]


async def shoot(browser, name, path, vp_name, w, h):
    ctx = await browser.new_context(viewport={"width": w, "height": h}, device_scale_factor=1)
    pg = await ctx.new_page()
    errors = []
    pg.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
    pg.on("pageerror", lambda e: errors.append(str(e)))
    resp = await pg.goto(BASE + path, wait_until="networkidle")
    await pg.wait_for_timeout(600)
    height = await pg.evaluate("() => document.body.scrollHeight")
    y = 0
    while y < height:
        y += 600
        await pg.evaluate("(y) => window.scrollTo(0, y)", y)
        await pg.wait_for_timeout(110)
    await pg.evaluate("() => window.scrollTo(0, 0)")
    await pg.wait_for_timeout(450)
    await pg.screenshot(path=f"{PREFIX}-{vp_name}-{name}.png")
    await pg.screenshot(path=f"{PREFIX}-{vp_name}-{name}-full.png", full_page=True)
    status = resp.status if resp else None
    overflow = await pg.evaluate(
        "() => document.documentElement.scrollWidth - document.documentElement.clientWidth"
    )
    await ctx.close()
    print(f"{vp_name:6} {name:10} status={status} overflow={overflow} errors={errors[:2]}")


async def main():
    os.makedirs(os.path.dirname(PREFIX) or ".", exist_ok=True)
    async with async_playwright() as p:
        chrome = os.environ.get("CHROME_BIN")
        b = await p.chromium.launch(executable_path=chrome) if chrome else await p.chromium.launch()
        for vp_name, w, h in VIEWPORTS:
            for name, path in PAGES:
                await shoot(b, name, path, vp_name, w, h)
        await b.close()


asyncio.run(main())
