from playwright.sync_api import sync_playwright
import tempfile,shutil,subprocess,os
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for name,width in [('resonance',1200),('flux-ar',390),('flux',1200),('resonance-ar',390)]:
        html=Path(tmp)/(name+'.html')
        subprocess.run(['node','cli/tohi.cjs','build','examples/physics/'+name+'.tohi','-t','html','-o',str(html)],check=True)
        p=browser.new_page(viewport={'width':width,'height':930})
        p.set_default_timeout(8000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content(html.read_text())
        p.wait_for_function('__vmRef.physics.get(1).time>0.1')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.evaluate("getComputedStyle(document.querySelector('.td-glass')).backdropFilter.includes('blur')")
        if os.getenv('TOHI_CAPTURE'):p.screenshot(path='/workspace/lab19/'+name+'.png',full_page=True)
        p.locator('.td-button').nth(1).click()
        p.wait_for_function('__vmRef.globals.running===false')
        p.get_by_role('slider').press('End')
        p.wait_for_function('__vmRef.physics.get(1).g>=10')
        p.locator('.td-button').first.click()
        p.locator('.td-button').nth(1).click()
        p.wait_for_function('__vmRef.globals.running===true')
        assert not errors,errors
        p.close()
    browser.close()
