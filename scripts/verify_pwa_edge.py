import asyncio, json, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                     "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8811"

FAKE_BIP = """
() => {
  const e = new Event('beforeinstallprompt');
  e.prompt = () => { window.__prompted = (window.__prompted || 0) + 1; };
  e.userChoice = Promise.resolve({ outcome: 'accepted', platform: 'web' });
  window.dispatchEvent(e);
}
"""

STANDALONE_PATCH = """
(() => {
  const orig = window.matchMedia.bind(window);
  window.matchMedia = function (q) {
    const m = orig(q);
    if (typeof q === 'string' && q.indexOf('display-mode') !== -1) {
      try { Object.defineProperty(m, 'matches', { get: () => q.indexOf('standalone') !== -1 }); } catch (e) {}
    }
    return m;
  };
})();
"""


async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME,
                                    args=["--no-sandbox", "--disable-dev-shm-usage"])

        # 1) standalone — 자동 안내 없음, 푸터 버튼 숨김, 영상 캐시 제외
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        await ctx.add_init_script(STANDALONE_PATCH)
        pg = await ctx.new_page()
        await pg.goto(BASE + "/", wait_until="load")
        await pg.wait_for_timeout(1300)
        await pg.evaluate(FAKE_BIP)
        await pg.wait_for_timeout(1500)
        out["standalone"] = await pg.evaluate("""() => ({
            matches: matchMedia('(display-mode: standalone)').matches,
            cardOpen: document.getElementById('pwa-card').classList.contains('is-open'),
            footerBtnHidden: document.querySelector('[data-install-open]').hidden
        })""")

        # 2) mp4 는 캐시되지 않아야 함
        await pg.evaluate("""async () => {
            try { const r = await fetch('/assets/video/radar-shorts.mp4', { headers: { Range: 'bytes=0-1023' } }); await r.arrayBuffer(); } catch (e) {}
        }""")
        await pg.wait_for_timeout(600)
        out["cacheHasMp4"] = await pg.evaluate("""async () => {
            const keys = await caches.keys();
            let mp4 = 0, total = 0;
            for (const k of keys) {
              const c = await caches.open(k);
              const reqs = await c.keys();
              total += reqs.length;
              mp4 += reqs.filter(r => r.url.indexOf('.mp4') !== -1).length;
            }
            return {mp4, total};
        }""")

        # 3) 오프라인 재방문 — 캐시로 열려야 함
        await pg.reload(wait_until="load")
        await pg.wait_for_timeout(1200)
        controller = await pg.evaluate("() => !!navigator.serviceWorker.controller")
        await ctx.set_offline(True)
        ok = False
        try:
            await pg.reload(wait_until="load", timeout=15000)
            await pg.wait_for_timeout(700)
            ok = await pg.evaluate("() => !!document.querySelector('.hero h1')")
        except Exception as e:
            ok = "error: " + str(e)[:120]
        out["offline"] = {"hasController": controller, "heroRenderedOffline": ok}
        await ctx.set_offline(False)
        await ctx.close()

        # 4) beforeinstallprompt 가 먼저 온 뒤 푸터 [앱 설치] 클릭 → 즉시 prompt
        ctx2 = await b.new_context(viewport={"width": 1440, "height": 900})
        pg2 = await ctx2.new_page()
        await pg2.goto(BASE + "/", wait_until="load")
        await pg2.evaluate(FAKE_BIP)
        await pg2.wait_for_timeout(1500)
        await pg2.click("[data-pwa-close]")
        await pg2.wait_for_timeout(400)
        before = await pg2.evaluate("() => window.__prompted || 0")
        await pg2.evaluate("() => document.querySelector('[data-install-open]').click()")
        await pg2.wait_for_timeout(300)
        out["footerAfterBip"] = {
            "promptBefore": before,
            "promptAfter": await pg2.evaluate("() => window.__prompted || 0"),
        }
        # 5) 모달·라이트박스보다 아래, 모바일 메뉴 열면 숨김
        await pg2.evaluate("() => document.body.classList.add('nav-open')")
        await pg2.wait_for_timeout(300)
        out["navOpenHidesCard"] = await pg2.evaluate(
            "() => getComputedStyle(document.getElementById('pwa-card')).visibility")
        await ctx2.close()
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))


asyncio.run(main())
