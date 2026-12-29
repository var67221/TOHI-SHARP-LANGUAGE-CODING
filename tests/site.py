"""Validate generated routes, language metadata and actual playground outputs."""
from html.parser import HTMLParser
from pathlib import Path
import hashlib,json,shutil,xml.etree.ElementTree as XML
from urllib.parse import urlparse
from playwright.sync_api import sync_playwright

base=Path('dist/public')
urls=XML.parse(base/'sitemap.xml').findall('.//{*}loc')
assert len(urls)==23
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
        if path in ['/','/ar/']:
            assert page.locator('h1').text_content()=='TOHI#'
            page.click('[data-sample=iq]')
            assert 'گول' in page.locator('[data-code=iq]').inner_text()
        if path.endswith('/playground/'):
            frame=page.frame_locator('#preview')
            frame.locator('canvas').wait_for()
            page.select_option('#selector','iraqi')
            frame.get_by_text('6',exact=True).wait_for()
            page.fill('#editor','SAY 13')
            page.click('#run')
            frame.get_by_text('13',exact=True).wait_for()
            page.click('#stop')
        if path.endswith('/reference/'):
            page.fill('#search','CANVAS')
            assert page.locator('details[open]').count()
    assert not errors,errors
    b.close()
print('Validated 22 localized pages, downloads and playground')
