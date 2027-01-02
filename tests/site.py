"""Validate generated routes, language metadata and actual playground outputs."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib,json,shutil,xml.etree.ElementTree as XML
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

base=Path('dist/public')
urls=XML.parse(base/'sitemap.xml').findall('.//{*}loc')
assert len(urls)==31
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        for k in ['href','src']:
            ref=values.get(k,'')
            if ref.startswith('/'):
                f=base/urlparse(ref).path.lstrip('/')
                assert (f/'index.html' if f.is_dir() else f).is_file(),f
for file in base.rglob('*.html'):
    Links().feed(file.read_text())
for line in (base/'files/SHA256SUMS').read_text().splitlines():
    sha,name=line.split()
    assert hashlib.sha256((base/'files'/name).read_bytes()).hexdigest()==sha

with sync_playwright() as p:
    b=p.chromium.launch(executable_path=shutil.which('chromium'))
    page=b.new_page(viewport={'width':360,'height':780})
    page.set_default_timeout(6000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    def route(r):
        file=base/urlparse(r.request.url).path.lstrip('/')
        r.fulfill(path=file/'index.html' if file.is_dir() else file)
    page.route('https://local.test/**',route)
    for item in urls:
        path=urlparse(item.text).path
        if path=='/studio/':continue
        page.goto('https://local.test'+path)
        assert page.locator('html').get_attribute('lang')==('ar' if path.startswith('/ar/') else 'en')
        assert page.locator('link[rel=canonical]').get_attribute('href')==item.text
        assert page.locator('h1').count()==1
        assert page.evaluate('document.body.scrollWidth<=innerWidth'),path
        json.loads(page.locator('script[type="application/ld+json"]').text_content())
        if path.endswith('/systems/'):
            assert page.locator('a[href^="/monitor/"]').count()>=1
            assert 'kernel64' in page.inner_text('article')
        if path=='/ar/ai/':
            assert page.locator('.lead bdi[dir=ltr]').first.inner_text()=='TOHI#'
            assert 'استخدم TOHI#' in page.locator('meta[name=description]').get_attribute('content')
        if path=='/ar/playground/':
            assert page.locator('#save bdi[dir=ltr]').inner_text()=='.tohi'
        if path in ['/','/ar/']:
            assert page.locator('h1').text_content()=='TOHI#'
            page.click('[data-sample=iq]')
            assert 'گول' in page.locator('[data-code=iq]').inner_text()
        if path.endswith('/playground/'):
            frame=page.frame_locator('#preview')
            frame.locator('canvas').wait_for()
            page.select_option('#selector','budget')
            frame.get_by_text('26000',exact=True).wait_for()
            page.select_option('#selector','iraqi')
            frame.get_by_text('6',exact=True).wait_for()
            page.fill('#editor','SAY 13')
            page.click('#run')
            frame.get_by_text('13',exact=True).wait_for()
            page.click('#stop')
        if path.endswith('/reference/'):
            page.fill('#search','CANVAS')
            assert page.locator('details[open]').count()
    page.set_viewport_size({'width':1340,'height':860})
    page.context.grant_permissions(['clipboard-read','clipboard-write'],origin='https://local.test')
    page.goto('https://local.test/')
    assert page.inner_text('#art-file')=='monitor.tohi'
    page.click('#art-next')
    assert page.inner_text('#art-file')=='tigris.tohi'
    page.click('#art-next')
    assert page.inner_text('#art-file')=='bloom.tohi'
    assert page.locator('#art-link').get_attribute('href')=='/playground/?example=bloom'
    page.click('#art-prev')
    assert page.inner_text('#art-file')=='tigris.tohi'
    page.click('[data-appearance]')
    page.click('#appearance [data-mode=dark]')
    page.click('#appearance [data-seed="#784bb6"]')
    page.click('#appearance [role=switch]')
    page.click('#appearance .md-done')
    page.keyboard.press('Control+k')
    page.fill('#find-input','FILTER(')
    page.wait_for_selector('#find-results a')
    page.keyboard.press('Enter')
    page.wait_for_url('**/reference/?q=*')
    assert 'FILTER(' in page.locator('dt.match').first.inner_text()
    assert page.locator('html').get_attribute('data-mode')=='dark'
    page.goto('https://local.test/getting-started/')
    page.click('article .copy')
    assert page.evaluate('navigator.clipboard.readText()')==page.locator('article pre code').first.inner_text()
    page.goto('https://local.test/studio/?lang=en')
    page.fill('#code','SAY "prior"')
    page.goto('https://local.test/playground/?example=library')
    frame=page.frame_locator('#preview')
    frame.get_by_text('49',exact=True).wait_for()
    page.fill('#editor','REPEAT 2 TIMES\nSAY 42\nENOUGH')
    page.click('#fmt')
    formatted='REPEAT 2 TIMES\n  SAY 42\nENOUGH'
    assert page.locator('#editor').input_value()==formatted
    page.select_option('#selector','functions')
    frame.get_by_text('14',exact=True).wait_for()
    page.select_option('#selector','library')
    page.click('#locale')
    page.wait_for_url('**/ar/playground/?example=library')
    assert page.locator('#editor').input_value()==formatted
    with page.expect_download() as downloaded:
        page.click('#save')
    assert downloaded.value.path().read_text()==formatted
    page.click('#open-studio')
    page.wait_for_selector('#code')
    assert page.locator('#code').input_value()==formatted
    assert page.locator('html').get_attribute('lang')=='ar'
    assert page.evaluate('TOHIAppearance.get()')==dict(mode='dark',seed='#784bb6',contrast=True)
    assert 'from=' not in page.url
    page.click('#menu summary')
    page.click('#restore')
    assert page.locator('#code').input_value()=='SAY "prior"'
    assert not errors,errors
    b.close()
print('Validated 30 localized pages, downloads and playground')
