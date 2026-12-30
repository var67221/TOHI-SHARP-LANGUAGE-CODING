"""Verify asset-backed projects on both localized Studio interfaces."""
from pathlib import Path
import shutil
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which("chromium"))
    for lang in ('en','ar'):
        tab=browser.new_page(viewport={"width":360,"height":780})
        tab.route('https://studio.test/**',lambda route:route.fulfill(path=Path('studio/index.html')))
        tab.goto('https://studio.test/?lang='+lang)
        assert tab.locator('.badge').first.is_visible()
        for folder in ['cafe','relay']:
            tab.locator('#folder16').set_input_files(str(Path('examples',folder).resolve()))
            tab.wait_for_function("name=>workspace.names.includes(name)",arg='logic/'+('flight' if folder=='relay' else 'prices')+'.tohi')
            assert tab.evaluate("!!compileOnly()")
            tab.locator('#run').click()
            view=tab.frame_locator('#view')
            if folder=='cafe':
                view.get_by_text('أضف قهوة',exact=True).click()
                view.get_by_text('2500 د.ع',exact=True).wait_for()
            else:
                view.locator('canvas').wait_for()
                tab.reload()
                tab.wait_for_function("workspace.names.includes('logic/flight.tohi')")
                assert tab.evaluate("!!compileOnly()")
        print(lang,'project folder import, preview and reload passed')
        tab.close()
    browser.close()
