"""유료회원존 ▶ 1분 미리보기 모달 — 로컬/라이브 검수.

usage: python3 scripts/verify_video_modal.py [base_url] [out_dir]
  기본 base_url = http://127.0.0.1:8781, out = verify/video
"""
import asyncio, os, sys, json

CHROME = os.environ.get("PW_CHROME", "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell")
if os.path.exists(CHROME):
    os.environ.setdefault("LD_LIBRARY_PATH",
                          "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
else:
    CHROME = None

from playwright.async_api import async_playwright

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8781"
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = sys.argv[2] if len(sys.argv) > 2 else os.path.join(ROOT, "verify", "video")
os.makedirs(OUT, exist_ok=True)

SIZES = (("pc1440", 1440, 950, 1), ("tab768", 768, 1000, 1),
         ("m390", 390, 844, 2), ("m320", 320, 800, 2))


async def main():
    report = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])
        for name, w, h, dsf in SIZES:
            ctx = await b.new_context(viewport={"width": w, "height": h}, device_scale_factor=dsf)
            pg = await ctx.new_page()
            errs = []
            pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
            pg.on("pageerror", lambda e: errs.append(str(e)))
            await pg.goto(BASE + "/members/?v=" + name, wait_until="load")
            await pg.wait_for_timeout(500)
            info = await pg.evaluate("""() => {
              const cards = [...document.querySelectorAll('.tool-card')];
              const foot = s => { const e = document.querySelector(s); if (!e) return null;
                 const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
              const plays = [...document.querySelectorAll('.tool-card__play')];
              return {
                ox: document.documentElement.scrollWidth - document.documentElement.clientWidth,
                cards: cards.length,
                plays: plays.length,
                playTexts: plays.map(p => p.innerText.trim()),
                dataIds: plays.map(p => p.getAttribute('data-video')),
                playBox: plays.length ? (() => { const r = plays[0].getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width), Math.round(r.height)]; })() : null,
                ctaBox: (() => { const e = document.querySelector('.tool-card__cta'); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(r.width), Math.round(r.height)]; })(),
                ctaOverflow: (() => { const e = document.querySelector('.tool-card__cta'); return e ? e.scrollWidth - Math.round(e.getBoundingClientRect().width) : null; })(),
                playOverflow: plays.length ? plays[0].scrollWidth - Math.round(plays[0].getBoundingClientRect().width) : null,
                cardInner: (() => { const c = document.querySelector('.tool-card'); const s = getComputedStyle(c); return Math.round(c.getBoundingClientRect().width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight)); })(),
                modalHidden: getComputedStyle(document.getElementById('video-modal')).visibility,
                iframeSrc: document.getElementById('video-frame').getAttribute('src'),
              };
            }""")
            await pg.screenshot(path=os.path.join(OUT, f"members-{name}.png"), full_page=True)

            # open first card's preview
            await pg.click(".tool-card__play")
            await pg.wait_for_timeout(1400)
            opened = await pg.evaluate("""() => {
              const m = document.getElementById('video-modal'), f = document.getElementById('video-frame');
              const fr = m.querySelector('.vmodal__frame').getBoundingClientRect();
              const pr = m.querySelector('.vmodal__panel').getBoundingClientRect();
              return {
                open: m.classList.contains('is-open'), aria: m.getAttribute('aria-hidden'),
                src: f.getAttribute('src'),
                title: document.querySelector('.vmodal__title').innerText,
                frame: [Math.round(fr.width), Math.round(fr.height), +(fr.height / fr.width).toFixed(3)],
                panel: [Math.round(pr.left), Math.round(pr.right), Math.round(pr.top), Math.round(pr.bottom)],
                vw: window.innerWidth, vh: window.innerHeight,
                bodyOverflow: document.body.style.overflow,
                focus: document.activeElement.className,
                scrollY: window.scrollY,
              };
            }""")
            await pg.screenshot(path=os.path.join(OUT, f"modal-{name}.png"))

            # close with ESC, confirm src cleared
            await pg.keyboard.press("Escape")
            await pg.wait_for_timeout(500)
            closed = await pg.evaluate("""() => {
              const m = document.getElementById('video-modal'), f = document.getElementById('video-frame');
              return { open: m.classList.contains('is-open'), src: f.getAttribute('src'),
                       bodyOverflow: document.body.style.overflow,
                       focus: document.activeElement.className };
            }""")

            # open second card, close by backdrop click
            await pg.click(".tool-card:nth-child(2) .tool-card__play")
            await pg.wait_for_timeout(900)
            src2 = await pg.evaluate("() => document.getElementById('video-frame').getAttribute('src')")
            await pg.mouse.click(4, 4) if False else None
            await pg.evaluate("() => document.getElementById('video-modal').click()")
            await pg.wait_for_timeout(400)
            back = await pg.evaluate("""() => { const m=document.getElementById('video-modal');
              return { open: m.classList.contains('is-open'), src: document.getElementById('video-frame').getAttribute('src') }; }""")

            report[name] = dict(page=info, modal=opened, closed=closed, secondSrc=src2, backdropClosed=back,
                                console=errs, url=pg.url)
            await ctx.close()
        await b.close()
    for k, v in report.items():
        print(k, json.dumps(v, ensure_ascii=False))
    with open(os.path.join(OUT, "report.json"), "w", encoding="utf-8") as f:
        json.dump(report, f, ensure_ascii=False, indent=1)


asyncio.run(main())
