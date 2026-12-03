#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이트 테마 감사 — (1) 남아 있는 어두운 면 (2) WCAG AA 미달 텍스트."""
import asyncio
import json
import os
import sys

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"
PAGES = ["/", "/education.html", "/books.html", "/privacy.html", "/members/"]

JS = r"""
() => {
  const lum = (r, g, b) => {
    const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const parse = s => {
    const m = (s || '').match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(',').map(x => parseFloat(x));
    return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
  };
  const alphaOver = (fg, bg) => ({ r: fg.r * fg.a + bg.r * (1 - fg.a), g: fg.g * fg.a + bg.g * (1 - fg.a), b: fg.b * fg.a + bg.b * (1 - fg.a), a: 1 });
  const effBg = el => {
    let n = el, acc = null;
    while (n && n.nodeType === 1) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c.a > 0) { acc = acc ? alphaOver(acc, c) : c; if (acc.a >= 0.999) break; }
      n = n.parentElement;
    }
    if (!acc) return { r: 255, g: 255, b: 255, a: 1 };
    if (acc.a < 1) return alphaOver(acc, { r: 255, g: 255, b: 255, a: 1 });
    return acc;
  };
  const dark = [], lowContrast = [];
  const vw = innerWidth * innerHeight;
  document.querySelectorAll('body *').forEach(el => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return;
    const r = el.getBoundingClientRect();
    if (r.width * r.height > vw * 0.04 && r.width > 60) {
      const bg = parse(cs.backgroundColor);
      if (bg && bg.a > 0.5) {
        const mix = alphaOver(bg, { r: 250, g: 248, b: 243, a: 1 });
        const L = lum(mix.r, mix.g, mix.b);
        if (L < 0.22) dark.push({ sel: el.tagName + '.' + (el.className || '').toString().slice(0, 50), L: +L.toFixed(3), area: Math.round(r.width * r.height) });
      }
    }
  });
  document.querySelectorAll('body *').forEach(el => {
    if (!el.childNodes.length) return;
    let hasText = false;
    el.childNodes.forEach(n => { if (n.nodeType === 3 && n.textContent.trim().length > 1) hasText = true; });
    if (!hasText) return;
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return;
    const fg0 = parse(cs.color); if (!fg0) return;
    const bg = effBg(el);
    const fg = fg0.a < 1 ? alphaOver(fg0, bg) : fg0;
    const L1 = lum(fg.r, fg.g, fg.b), L2 = lum(bg.r, bg.g, bg.b);
    const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.7 && weight >= 700);
    const need = large ? 3 : 4.5;
    if (ratio < need) {
      lowContrast.push({ sel: el.tagName + '.' + (el.className || '').toString().slice(0, 40), ratio: +ratio.toFixed(2), need, size: +size.toFixed(1), text: (el.textContent || '').trim().slice(0, 30), color: cs.color, bg: `rgb(${Math.round(bg.r)},${Math.round(bg.g)},${Math.round(bg.b)})` });
    }
  });
  return { dark, lowContrast };
}
"""


async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get("CHROME_BIN"))
        for vp in [(1440, 900), (390, 844)]:
            pg = await b.new_page(viewport={"width": vp[0], "height": vp[1]})
            for path in PAGES:
                await pg.goto(BASE + path, wait_until="networkidle")
                await pg.wait_for_timeout(400)
                res = await pg.evaluate(JS)
                print(f"== {vp[0]}x{vp[1]} {path}: dark={len(res['dark'])} lowContrast={len(res['lowContrast'])}")
                for d in res["dark"]:
                    print("   DARK", d)
                seen = set()
                for l in res["lowContrast"]:
                    k = (l["sel"], l["color"], l["bg"])
                    if k in seen:
                        continue
                    seen.add(k)
                    print("   LOW ", l)
            await pg.close()
        await b.close()


asyncio.run(main())
