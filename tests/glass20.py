from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil, subprocess, tempfile

with tempfile.TemporaryDirectory() as tmp, sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'))
    for name, width, lang in [('prism', 1160, 'en'), ('prism-ar', 360, 'ar')]:
        html = Path(tmp)/(name+'.html')
        subprocess.run(['node','cli/tohi.cjs','web','examples/design/'+name+'.tohi','-o',str(html)],check=True)
        page = browser.new_page(viewport={'width':width,'height':760}, reduced_motion='reduce')
        errors=[]
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.set_content(html.read_text())
        page.wait_for_selector('.td-lens.ready')
        assert page.locator('html').get_attribute('lang')==lang
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert page.locator('feDisplacementMap').count()==1
        assert page.locator('feImage').get_attribute('href').startswith('data:image/png')
        dock=page.locator('.td-glass')
        assert dock.bounding_box()['width']>=300
        assert 'url(' in dock.evaluate('el=>getComputedStyle(el).backdropFilter')
        def sample():
            return page.evaluate("String(Array.from(__g.getImageData(2,2,1,1).data))")
        colors={sample()}
        for i in [0,1,3]:
            btn=page.get_by_role('button').nth(i)
            btn.press('Enter')
            page.wait_for_function("old=>!old.includes(String(Array.from(__g.getImageData(2,2,1,1).data)))",
                                   arg=list(colors))
            colors.add(sample())
            assert btn.get_attribute('aria-pressed')=='true'
            assert page.locator('[aria-pressed=true]').count()==1
            assert abs(btn.bounding_box()['x']-page.locator('.td-lens').bounding_box()['x'])<2
        assert len(colors)==4
        before=dock.get_attribute('data-lens-size')
        page.set_viewport_size({'width':320,'height':720})
        page.wait_for_function("old=>document.querySelector('.td-glass').dataset.lensSize!==old",arg=before)
        assert page.locator('feDisplacementMap').count()==1
        page.emulate_media(forced_colors='active')
        assert dock.evaluate('el=>getComputedStyle(el).backdropFilter')=='none'
        assert not errors,errors
        page.close()
    browser.close()
