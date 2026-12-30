"""Real browser exercise of project editing, offline storage, exports and keyboard actions."""
from pathlib import Path
from shutil import which
import subprocess, tempfile
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=which("chromium"))
    page=browser.new_page(viewport={"width":1280,"height":800})
    page.set_default_timeout(7000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.route("https://studio.test/**",lambda r:r.fulfill(path=Path("studio/index.html")))
    page.goto("https://studio.test/?lang=en")
    page.wait_for_function("!document.querySelector('#png').disabled")
    click=page.click
    key=page.keyboard.press
    ev=page.evaluate
    def menu(id):
        click('#menu summary')
        click('#'+id)
    def value():
        return page.locator('#code').input_value()
    def check_sizes():
        page.evaluate('document.fonts.ready')
        for w in [320,360,390,446,570,600,768,861,940,1041,1280]:
            page.set_viewport_size({'width':w,'height':740})
            assert ev('document.body.scrollWidth<=innerWidth'),w
            assert ev("""[...document.querySelectorAll('nav button,header>button,.tools button')].filter(b=>b.offsetWidth)
                         .every(b=>b.getBoundingClientRect().left>=0&&b.getBoundingClientRect().right<=innerWidth+.01)"""),w
    check_sizes()
    page.fill('#code','SAY FIL')
    key('Control+Space')
    page.wait_for_selector('#completions strong:text-is("FILTER")')
    key('Tab')
    assert value()=='SAY FILTER',value()
    page.fill('#code','جيب "ara')
    key('Control+Space')
    key('Tab')
    assert value()=='جيب "arabic'
    page.fill('#code','كرر ٢ مرات\nگول ٣\nبس')
    key('Control+k')
    page.fill('#command-q','تنسيق')
    key('Enter')
    assert value()=='كرر ٢ مرات\n  گول ٣\nبس'
    click('#file-add')
    page.fill('#new-name','../bad')
    key('Enter')
    assert page.inner_text('#file-error')
    page.fill('#new-name','math')
    key('Enter')
    assert ev('workspace.active')=='math.tohi'
    page.fill('#code','سوي ضعف(س) = س * ٢')
    click('#buffers .entry')
    page.fill('#code','جيب "./math.tohi"\nگول ضع')
    key('Control+Space')
    key('Tab')
    assert value().endswith('ضعف')
    page.keyboard.insert_text('(٢١)')
    click('#run')
    page.wait_for_function("term.textContent.includes('42')")
    click('#buffers button:last-child')
    page.fill('#code','سوي ضعف(س) = س * ٣')
    # Running from an unsaved library targets the current entry, with no stale cache.
    key('Control+Enter')
    page.wait_for_function("term.textContent.includes('63')")
    assert ev('workspace.active')=='math.tohi'
    with page.expect_download() as downloaded:
        menu('bundle')
    bundled=downloaded.value.path().read_text()
    assert './math.tohi' in bundled and 'جيب' not in bundled
    with tempfile.TemporaryDirectory() as t:
        path=Path(t)/'main.tohi'
        path.write_text(bundled)
        assert subprocess.check_output(['node','cli/tohi.cjs','run',path],text=True)=='63\n'
    with page.expect_download() as downloaded:
        menu('source')
    assert downloaded.value.suggested_filename=='math.tohi'
    assert downloaded.value.path().read_text()==value()
    menu('exportNative')
    with page.expect_download() as downloaded:
        click('#nativeSave')
    elf=downloaded.value.path()
    assert elf.read_bytes().startswith(b'\x7fELF')
    elf.chmod(0o700)
    assert subprocess.check_output([elf],text=True,timeout=3)=='63\n'
    with page.expect_download() as downloaded:
        menu('web')
    html=downloaded.value.path().read_text()
    assert 'const __BYTECODE' in html and 'function parseProgram(' not in html
    frame=browser.new_page()
    frame.set_content(html)
    frame.get_by_text('63',exact=True).wait_for(timeout=6000)
    frame.close()
    click('#language')
    page.wait_for_function("document.documentElement.lang==='ar'")
    check_sizes()
    assert ev('workspace.active')=='math.tohi'
    assert len(ev('workspace.names'))==2
    assert value().endswith('٣')
    page.fill('#code','سوي غير(ن)\nرجع ن')
    page.wait_for_selector('#problems')
    click('#problems')
    assert ev('workspace.active')=='math.tohi'
    assert './math.tohi' in page.inner_text('#term')
    page.fill('#code','سوي ضعف(س) = س * ٤')
    page.wait_for_selector('#problems',state='hidden')
    menu('set-entry')
    assert ev('workspace.entry')=='math.tohi'
    click('#settings')
    page.locator('#hints').uncheck()
    key('Escape')
    page.reload()
    assert not page.locator('#hints').is_checked()
    assert ev('workspace.entry')=='math.tohi'
    assert value().endswith('٤')
    click('#menu summary')
    page.set_input_files('#import',[
        {'name':'تعريف.tohi','mimeType':'text/plain','buffer':'دالة جمع(س،ص) = س + ص'.encode()},
        {'name':'main.tohi','mimeType':'text/plain','buffer':'استخدم "./تعريف.tohi"\nاطبع جمع(٢،٩)'.encode()}])
    page.wait_for_function("workspace.names.includes('تعريف.tohi')")
    assert ev('workspace.active')=='main.tohi'
    click('#run')
    page.wait_for_function("[...term.children].some(x=>x.innerText==='11')")
    for k in ['أمسية على دجلة','وردة قطبية']:
        page.select_option('#project',k)
        page.wait_for_function("!document.querySelector('#png').disabled")
        assert ev("document.querySelector('#pixels').innerText.includes('px')")
        menu('restore')
        assert ev("workspace.names.includes('تعريف.tohi')")
    click('nav [data-v=guide]')
    page.fill('#q','GLENGTH')
    assert 'عِرَاق' in page.inner_text('#ref')
    assert not errors,errors
    browser.close()
print('Studio projects, keyboard tools, both locales, VM, offline HTML and Linux ELF passed')
