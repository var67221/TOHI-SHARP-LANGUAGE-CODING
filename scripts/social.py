"""Build the TOHI# social card using the bundled typeface and native SVG output."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
from base64 import b64encode

def font(name, file):
    encoded=b64encode(Path('design/fonts/'+file+'.woff2').read_bytes()).decode('ascii')
    return '@font-face{font-family:'+name+';font-weight:100 1000;src:url(data:font/woff2;base64,'+encoded+')}'

with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1200,'height':630})
    page.set_content('<!doctype html><meta charset="utf-8"><style>'+font('Sans','sans')+font('Arabic','arabic')+"""
    *{box-sizing:border-box}
    body{margin:0;display:grid;grid-template-columns:47% 53%;align-items:center;background:#f8f2ff;
         height:630px;font-family:Sans,Arabic,sans-serif;color:#12211a}
    section{margin-left:62px;display:flex;flex-direction:column;align-items:flex-start}
    section img{width:82px;height:82px}
    h1{margin:40px 0 8px;font-size:163px;font-weight:630;letter-spacing:-.069em;line-height:1}
    h1 span{color:#7136b8}
    p{font-size:39px;letter-spacing:-.04em;font-weight:520;line-height:1.15;margin:0}
    aside{display:flex;gap:12px;margin-top:41px}
    aside span{padding:11px 19px;border-radius:40px;font-size:22px;background:#e6ceff;color:#15372c;font-weight:520}
    aside span:nth-child(2){background:#d8e6ff;color:#243a59}
    aside span:nth-child(3){background:#fbe0cd;color:#4e301b}
    body>svg{border-radius:60px;width:735px;height:auto}
    </style><section>"""+('<img alt="" src="data:image/webp;base64,'+b64encode(Path('site/tohi.webp').read_bytes()).decode()+'">')+"""
    <h1>TOHI<span>#</span></h1><p>Programming Language</p>
    <aside><span>English</span><span>العربية</span><span>عراقي</span></aside>
    </section>"""+Path('site/tigris.svg').read_text())
    page.evaluate('document.fonts.ready')
    page.screenshot(path='site/social.png')
    browser.close()
