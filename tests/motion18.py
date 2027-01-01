from playwright.sync_api import sync_playwright
import tempfile,shutil,subprocess
from pathlib import Path
with tempfile.TemporaryDirectory() as tmp,sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'))
    for name,width in [('motion',1050),('orbit-ar',360)]:
        html=Path(tmp)/(name+'.html')
        subprocess.run(['node','cli/tohi.cjs','build','examples/design/'+name+'.tohi','-t','html','-o',str(html)],check=True)
        p=browser.new_page(viewport={'width':width,'height':820},reduced_motion='no-preference')
        p.set_default_timeout(6500)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.set_content(html.read_text())
        p.wait_for_selector('.td-button')
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert p.evaluate("__tracks.get('note')[0].effect.getKeyframes().length")==61
        assert p.evaluate("__tracks.get('panels')[1].effect.getTiming().delay")==140
        buttons=p.locator('.td-button')
        buttons.nth(0).click()
        p.wait_for_function("__tracks.get('orbit')[0].playState==='paused'")
        p.get_by_role('slider').press('End')
        p.wait_for_function("__tracks.get('orbit')[0].currentTime===6500")
        buttons.nth(1).click()
        buttons.nth(2).click()
        p.wait_for_function("__tracks.get('orbit')[0].playbackRate===0.4")
        buttons.nth(3).click()
        p.wait_for_function("__tracks.get('orbit')[0].playbackRate===2")
        buttons.nth(4).click()
        p.wait_for_function("__tracks.get('orbit')[0].effect.getTiming().direction==='reverse'")
        assert p.evaluate("""()=>{try{__animate('bad',[],1,0,0,'linear',false)}catch(e){return !__tracks.has('bad')}return false}""")
        p.emulate_media(reduced_motion='reduce')
        p.wait_for_function('__tracks.size===0')
        buttons.nth(1).click()
        assert p.evaluate('__tracks.size===0')
        assert not errors,errors
        p.close()
        print(name,'animation controls and accessibility passed')
    browser.close()
