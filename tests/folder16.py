import zipfile
"""Verify asset-backed projects on both localized Studio interfaces."""
from pathlib import Path
import shutil, base64, os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    for lang in ('en','ar'):
        tab=browser.new_page(viewport={"width":360,"height":780})
        tab.route('https://studio.test/**',lambda route:route.fulfill(path=Path('studio/index.html')))
        tab.goto('https://studio.test/?lang='+lang)
        assert tab.locator('.badge').first.is_visible()
        for folder in ['cafe','relay']:
            root=Path('examples',folder)
            picker=tab.locator('#folder16')
            if os.getenv('CI'):
                # Headless runners may block the native directory chooser.
                files=[(f.relative_to(root.parent).as_posix(),base64.b64encode(f.read_bytes()).decode())
                       for f in root.rglob('*') if f.is_file()]
                picker.evaluate("""(el, files)=>{
                    const data=new DataTransfer()
                    for(const [path,b64] of files){
                        const file=new File([Uint8Array.from(atob(b64),c=>c.charCodeAt(0))],path.split('/').pop())
                        Object.defineProperty(file,'webkitRelativePath',{value:path})
                        data.items.add(file)
                    }
                    el.files=data.files
                    el.dispatchEvent(new Event('change',{bubbles:true}))
                }""",files)
            else:
                picker.set_input_files(str(root.resolve()))
            tab.wait_for_function("name=>workspace.names.includes(name)",arg='logic/'+('flight' if folder=='relay' else 'prices')+'.tohi')
            assert tab.evaluate("!!compileOnly()")
            assert not tab.locator('#ai-help').count()
            with tab.expect_download() as download:
                tab.locator('#zip-project').evaluate('(b)=>b.click()')
            with zipfile.ZipFile(download.value.path()) as z:
                for f in root.rglob('*'):
                    if f.suffix in ['.tohi','.png','.wav','.json']:
                        assert z.read(f.relative_to(root).as_posix())==f.read_bytes()
            tab.locator('#run').click()
            view=tab.frame_locator('#view')
            if folder=='cafe':
                view.get_by_text('أضف قهوة',exact=True).evaluate('(button) => button.click()')
                view.get_by_text('2500 د.ع',exact=True).wait_for()
            else:
                view.locator('canvas').wait_for()
                tab.reload()
                tab.wait_for_function("workspace.names.includes('logic/flight.tohi')")
                assert tab.evaluate("!!compileOnly()")
        print(lang,'project folder import, preview and reload passed')
        tab.close()
    browser.close()
