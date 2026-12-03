import asyncio, json, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                     "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"

BASE = sys.argv[1] if len(sys.argv) > 1 else "http://localhost:8811"
OUT = "verify"
os.makedirs(OUT, exist_ok=True)

FAKE_BIP = """
() => {
  const e = new Event('beforeinstallprompt');
  e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; };
  e.userChoice = Promise.resolve({ outcome: 'dismissed', platform: 'web' });
  window.dispatchEvent(e);
}
"""

ANDROID_UA = "Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Mobile Safari/537.36"
IOS_UA = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1"


async def rects(pg):
    return await pg.evaluate("""() => {
      const out = {};
      const card = document.getElementById('pwa-card');
      const cta = document.querySelector('.hero__actions');
      const r = card.getBoundingClientRect();
      out.card = {x:r.x,y:r.y,w:r.width,h:r.height, bottom:r.bottom, right:r.right};
      out.cardVisible = card.classList.contains('is-open') && !card.hidden;
      if (cta) { const c = cta.getBoundingClientRect(); out.cta = {x:c.x,y:c.y,w:c.width,h:c.height,bottom:c.bottom,right:c.right}; }
      out.viewport = {w: innerWidth, h: innerHeight};
      out.overflowX = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      return out;
    }""")


def overlap(a, b):
    if not a or not b:
        return 0
    x = max(0, min(a["right"], b["right"]) - max(a["x"], b["x"]))
    y = max(0, min(a["bottom"], b["bottom"]) - max(a["y"], b["y"]))
    return round(x * y)


async def main():
    res = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME,
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])
        # ---------- 1. 자산 응답 --------
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        pg = await ctx.new_page()
        statuses = {}
        for path in ["/", "/manifest.webmanifest", "/sw.js",
                     "/assets/icons/icon-192.png", "/assets/icons/icon-512.png",
                     "/assets/icons/icon-maskable-512.png", "/assets/icons/apple-touch-icon.png",
                     "/members/"]:
            r = await pg.request.get(BASE + path)
            statuses[path] = r.status
        res["statuses"] = statuses
        res["manifest"] = await (await pg.request.get(BASE + "/manifest.webmanifest")).json()

        # ---------- 2. SW 등록 --------
        await pg.goto(BASE + "/", wait_until="load")
        sw = await pg.evaluate("""async () => {
            if (!('serviceWorker' in navigator)) return {ok:false, why:'no sw'};
            const reg = await navigator.serviceWorker.getRegistration('/');
            return {ok: !!reg, scope: reg && reg.scope, active: !!(reg && reg.active)};
        }""")
        await pg.wait_for_timeout(1200)
        sw2 = await pg.evaluate("""async () => {
            const reg = await navigator.serviceWorker.getRegistration('/');
            const keys = await caches.keys();
            let cached = 0;
            if (keys.length) { const c = await caches.open(keys[0]); cached = (await c.keys()).length; }
            return {active: !!(reg && reg.active), state: reg && reg.active && reg.active.state, caches: keys, cached};
        }""")
        res["sw"] = {**sw, **sw2}

        # ---------- 3. PC 자동 안내 --------
        await pg.evaluate(FAKE_BIP)
        await pg.wait_for_timeout(1300)
        r = await rects(pg)
        res["pc"] = {"rects": r, "ctaOverlapArea": overlap(r["card"], r.get("cta"))}
        await pg.screenshot(path=f"{OUT}/pwa-pc.png")
        # 설치 버튼 → prompt 호출
        await pg.click("[data-pwa-install]")
        await pg.wait_for_timeout(300)
        res["pc"]["prompted"] = await pg.evaluate("() => window.__prompted || 0")
        res["pc"]["cardAfterPrompt"] = await pg.evaluate(
            "() => document.getElementById('pwa-card').classList.contains('is-open')")

        # ---------- 4. 닫기 → 3일 저장 ----------
        await pg.evaluate(FAKE_BIP)
        await pg.wait_for_timeout(1300)
        await pg.click("[data-pwa-close]")
        await pg.wait_for_timeout(400)
        stored = await pg.evaluate("() => localStorage.getItem('kbz.pwa.dismissedAt')")
        await pg.reload(wait_until="load")
        await pg.evaluate(FAKE_BIP)
        await pg.wait_for_timeout(1400)
        res["dismiss"] = {"stored": bool(stored), "reopenAfterReload": await pg.evaluate(
            "() => document.getElementById('pwa-card').classList.contains('is-open')")}

        # ---------- 5. 푸터 [앱 설치] — BIP 없이 수동 안내 --------
        await pg.evaluate("() => localStorage.removeItem('kbz.pwa.dismissedAt')")
        await pg.reload(wait_until="load")
        await pg.wait_for_timeout(600)
        btn_hidden = await pg.evaluate("() => document.querySelector('[data-install-open]').hidden")
        await pg.evaluate("() => document.querySelector('[data-install-open]').click()")
        await pg.wait_for_timeout(400)
        res["manual"] = {"footerBtnHidden": btn_hidden,
                         "pane": await pg.evaluate(
                             "() => { const c=document.getElementById('pwa-card'); const p=c.querySelector('[data-pwa-pane=\\\"manual\\\"]'); return {open:c.classList.contains('is-open'), manualShown: !p.hidden}; }")}
        await pg.screenshot(path=f"{OUT}/pwa-pc-manual.png")

        # ---------- 6. standalone → 자동 팝업 없음 ----------
        pg2 = await ctx.new_page()
        cdp = await ctx.new_cdp_session(pg2)
        await cdp.send("Emulation.setEmulatedMedia", {"features": [{"name": "display-mode", "value": "standalone"}]})
        await pg2.goto(BASE + "/", wait_until="load")
        await pg2.evaluate(FAKE_BIP)
        await pg2.wait_for_timeout(1500)
        res["standalone"] = await pg2.evaluate("""() => ({
            matches: matchMedia('(display-mode: standalone)').matches,
            open: document.getElementById('pwa-card').classList.contains('is-open'),
            footerBtnHidden: document.querySelector('[data-install-open]').hidden
        })""")
        await pg2.close()
        await ctx.close()

        # ---------- 7. 모바일(390x844) 자동 안내 --------
        mctx = await b.new_context(viewport={"width": 390, "height": 844}, user_agent=ANDROID_UA,
                                   device_scale_factor=2, is_mobile=True, has_touch=True)
        mp = await mctx.new_page()
        await mp.goto(BASE + "/", wait_until="load")
        await mp.evaluate(FAKE_BIP)
        await mp.wait_for_timeout(1400)
        mr = await rects(mp)
        res["mobile"] = {"rects": mr, "ctaOverlapArea": overlap(mr["card"], mr.get("cta"))}
        await mp.screenshot(path=f"{OUT}/pwa-mobile.png")
        res["mobile"]["ctaBox"] = await mp.evaluate("""() => { const c = document.querySelector('.hero__actions').getBoundingClientRect(); return {top:c.top,bottom:c.bottom,visible: c.top < innerHeight && c.bottom > 0}; }""")
        await mctx.close()

        # ---------- 8. iOS Safari 안내 --------
        ictx = await b.new_context(viewport={"width": 390, "height": 844}, user_agent=IOS_UA,
                                   device_scale_factor=2, is_mobile=True, has_touch=True)
        ip = await ictx.new_page()
        await ip.goto(BASE + "/", wait_until="load")
        await ip.wait_for_timeout(1600)
        res["ios"] = await ip.evaluate("""() => { const c=document.getElementById('pwa-card');
            const ios=c.querySelector('[data-pwa-pane="ios"]');
            return {open:c.classList.contains('is-open'), iosShown: !ios.hidden, promptShown: !c.querySelector('[data-pwa-pane="prompt"]').hidden}; }""")
        await ip.screenshot(path=f"{OUT}/pwa-ios.png")
        await ictx.close()
        await b.close()

    print(json.dumps(res, ensure_ascii=False, indent=1))


asyncio.run(main())
