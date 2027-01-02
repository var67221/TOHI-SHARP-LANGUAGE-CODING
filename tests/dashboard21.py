from pathlib import Path
from playwright.sync_api import sync_playwright
import tempfile, shutil, subprocess, os, json
with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    folder=Path(tmp)/'system'
    cli=['node','cli/tohi.cjs']
    subprocess.run([*cli,'init',folder,'--systems'],check=True)
    subprocess.run([*cli,'build',folder,'-t','wasm-app','--template',folder/'dashboard.html.in'],check=True)
    out=folder/'main.app.html'
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for w,h in [(1280,920),(375,830)]:
        p=browser.new_page(viewport={'width':w,'height':h})
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('https://local.test/**',lambda r:r.fulfill(path=out))
        p.goto('https://local.test/'+('?lang=ar' if w<400 else ''))
        assert p.evaluate('document.body.scrollWidth<=innerWidth')
        assert p.locator('.used').count()==3
        p.locator('#one').click()
        assert p.evaluate('state')==1
        p.locator('#run').click()
        p.wait_for_function('state>=22')
        p.locator('#run').click()
        assert p.evaluate('!timer')
        if os.getenv('TOHI_CAPTURE'):p.screenshot(path=str(Path(os.environ['TOHI_CAPTURE'])/(str(w)+'.png')),full_page=True)
        p.locator('#run').click()
        p.wait_for_function('!timer && state===36')
        assert p.locator('.used').count()==0
        assert p.locator('#samples').text_content()=='288'
        with p.expect_download() as info:p.locator('#snapshot').click()
        data=json.loads(info.value.path().read_text())
        assert data['ready']==0 and [r['value'] for r in data['workers']]==[113,24,3792]
        p.locator('#reset').click()
        assert p.evaluate('!timer && state===0 && filtered.length===0')
        p.locator('#locale').click()
        assert not errors,errors
        p.close()
