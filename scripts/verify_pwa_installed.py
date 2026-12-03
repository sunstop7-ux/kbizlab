import asyncio, json, os, sys
os.environ.setdefault("LD_LIBRARY_PATH",
                     "/workspace/tools/sysroot/usr/lib/x86_64-linux-gnu:/workspace/tools/sysroot/lib/x86_64-linux-gnu")
from playwright.async_api import async_playwright

CHROME = "/workspace/tools/chrome-headless-shell-linux64/chrome-headless-shell"
BASE = sys.argv[1] if len(sys.argv) > 1 else "https://kbizlab.co.kr"


async def main():
    out = {}
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CHROME, args=["--no-sandbox", "--disable-dev-shm-usage"])
        ctx = await b.new_context(viewport={"width": 1440, "height": 900})
        pg = await ctx.new_page()
        await pg.goto(BASE + "/", wait_until="load")
        await pg.evaluate("() => localStorage.setItem('kbz.pwa.installed','1')")
        await pg.evaluate("() => document.querySelector('[data-install-open]').click()")
        await pg.wait_for_timeout(400)
        out["installedPane"] = await pg.evaluate("""() => {
            const c = document.getElementById('pwa-card');
            return {open: c.classList.contains('is-open'),
                    installed: !c.querySelector('[data-pwa-pane="installed"]').hidden,
                    manual: !c.querySelector('[data-pwa-pane="manual"]').hidden};
        }""")
        await pg.screenshot(path="verify/pwa-pc-installed.png")
        # 재설치 가능(BIP) → 설치 기록 지우고 자동 안내 재개
        await pg.evaluate("""() => {
            const e = new Event('beforeinstallprompt');
            e.prompt = () => {}; e.userChoice = Promise.resolve({outcome:'dismissed'});
            window.dispatchEvent(e);
        }""")
        await pg.wait_for_timeout(1400)
        out["bipClearsInstalled"] = await pg.evaluate("""() => ({
            stored: localStorage.getItem('kbz.pwa.installed'),
            promptPane: !document.querySelector('[data-pwa-pane="prompt"]').hidden
        })""")
        await b.close()
    print(json.dumps(out, ensure_ascii=False, indent=1))


asyncio.run(main())
