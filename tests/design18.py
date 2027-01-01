from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile,subprocess,shutil,os
cli=['node','cli/tohi.cjs']
with tempfile.TemporaryDirectory() as temp, sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for lang,target,width in [('en','pwa',1280),('ar','site',360),('en','site',800),('ar','pwa',1920)]:
        folder=Path(temp)/str(width)
        sample='examples/design/'+('main' if lang=='en' else 'arabic')+'.tohi'
        subprocess.run([*cli,'build',sample,'-t',target,'-o',str(folder)],check=True)
        proc=subprocess.Popen([*cli,'serve',str(folder),'0'],stdout=subprocess.PIPE,text=True)
        try:
            url=proc.stdout.readline().strip()
            ctx=browser.new_context(viewport={'width':width,'height':900},has_touch=width<=800,reduced_motion='reduce')
            page=ctx.new_page()
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(url)
            page.wait_for_selector('h1',timeout=5000)
            assert page.locator('html').get_attribute('lang')==lang
            assert page.locator('.td-chart span').count()==24
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
            assert page.evaluate("getComputedStyle(document.querySelector('main')).animationName==='none'")
            if os.getenv('TOHI_CAPTURE'):
                page.screenshot(path='/workspace/TOHI-18-'+str(width)+'.png',full_page=True)
            sw=page.get_by_role('switch')
            sw.click()
            assert sw.get_attribute('aria-checked')=='false'
            page.get_by_role('slider').press('Home')
            page.wait_for_function("document.querySelector('output').value==='0%'")
            page.locator('.td-button').last.click()
            page.wait_for_selector('body.light')
            assert sw.get_attribute('aria-checked')=='false'
            assert page.get_by_role('slider').input_value()=='0'
            page.locator('.td-button').first.click()
            page.wait_for_function("document.querySelector('output').value==='50%'")
            if target=='pwa':
                page.evaluate("navigator.serviceWorker.ready.then(()=>true)")
                page.reload()
                page.wait_for_selector('body.dark')
                ctx.set_offline(True)
                page.reload()
                page.wait_for_selector('h1',timeout=5000)
            assert not errors,errors
            ctx.close()
            print(lang,target,width,'passed')
        finally:
            proc.terminate()
            proc.wait()
    browser.close()
