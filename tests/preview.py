"""Use the same webview HTML, CSP and sandbox as the desktop extension."""
import subprocess
from shutil import which
from playwright.sync_api import sync_playwright

js = """
const {render}=require('./editors/vscode/preview.cjs')
const {compile}=require('./compiler/service.cjs')
const {web}=require('./cli/tohi.cjs')
const src='USE "numbers"\\nCANVAS 320, 240\\nDRAW CIRCLE 160,120,40,"gold"\\nSAY square(7)\\nSAY "</script><b>text</b>"'
process.stdout.write(render(web(compile(src)), 'example.tohi'))
"""
html=subprocess.check_output(['node','-e',js],text=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page()
    errors=[]
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda e: print(e.text) if e.type=='error' else None)
    # Serve a real UTF-8 webview document on its own origin. document.write
    # into about:blank does not match VS Code's sandboxed navigation model.
    url='https://webview.test/preview'
    unexpected=[]
    def serve(route):
        if route.request.url==url:
            route.fulfill(body=html,content_type='text/html; charset=utf-8')
        else:
            unexpected.append(route.request.url)
            route.abort()
    page.route('**/*',serve)
    page.goto(url,wait_until='domcontentloaded')
    frame=page.frame_locator('iframe')
    frame.locator('canvas').wait_for(timeout=5000)
    assert frame.locator('.l').all_text_contents()==['49','</script><b>text</b>']
    page.wait_for_function("document.querySelector('#stats').innerText.includes('VM ops')")
    assert page.locator('iframe').get_attribute('sandbox')=='allow-scripts'
    assert frame.locator('b').count()==0
    assert frame.locator('canvas').evaluate('''c => Array.from(
        c.getContext("2d").getImageData(c.width/2,c.height/2,1,1).data)''')==[255,215,0,255]
    assert not unexpected,unexpected
    assert not errors,errors
    browser.close()
print('VS Code preview rendered in a sandbox with the real VM')
