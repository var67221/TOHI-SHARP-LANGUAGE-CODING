from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile, shutil, subprocess, os
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    out=Path(tmp)/'monitor.html'
    subprocess.run(['node','cli/tohi.cjs','build','examples/systems/monitor.tohi','-t','console','-o',out],check=True)
    b=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for w,h in [(1120,870),(360,740)]:
        page=b.new_page(viewport={'width':w,'height':h})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.route('https://local.test/**',lambda r:r.fulfill(path=out))
        page.goto('https://local.test/monitor'+('?lang=ar' if w<400 else ''))
        page.set_default_timeout(4000)
        assert page.locator('html').get_attribute('lang')==('ar' if w<400 else 'en')
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        assert page.evaluate('state')==0
        if os.getenv('TOHI_CAPTURE'):page.screenshot(path=str(Path(os.environ['TOHI_CAPTURE'])/(str(w)+'.png')),full_page=True)
        page.keyboard.press('b')
        assert page.evaluate('state')==6
        page.locator('#space').click()
        assert page.evaluate('state')==7
        page.locator('[data-key="28"]').click()
        assert page.evaluate('state')==36
        page.locator('[data-key="19"]').click()
        assert page.evaluate('state')==0
        page.locator('#locale').click()
        assert page.locator('html').get_attribute('lang')==('en' if w<400 else 'ar')
        with page.expect_download() as info:page.locator('#capture').click()
        assert info.value.path().read_bytes().startswith(b'\x89PNG')
        assert not errors,errors
        page.close()
