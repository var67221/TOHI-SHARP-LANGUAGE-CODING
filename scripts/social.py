"""Render the Open Graph image from the language logo and the Dunes example."""
from playwright.sync_api import sync_playwright
from pathlib import Path
from shutil import which
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=which('chromium'))
    page=browser.new_page(viewport={'width':1200,'height':630})
    page.set_content("""<style>
    body{margin:0;display:flex;align-items:center;background:#f7f8f2;height:630px;font-family:system-ui;color:#12291f}
    section{margin:0 52px;width:455px;flex-shrink:0}
    h1{margin:24px 0 18px;font-size:140px;letter-spacing:-10px;line-height:1}b{color:#15835f}
    p{font-size:27px;line-height:1.45;margin:0}section svg{width:76px;height:76px}
    body>svg{border-radius:32px;width:720px;height:auto;flex-shrink:0}
    </style><section>"""+Path('editors/vscode/icons/tohi.svg').read_text()+"""<h1>TOHI<b>#</b></h1><p>Programming Language<br>English · العربية · عراقي</p></section>"""+Path('site/dunes.svg').read_text())
    page.screenshot(path='site/social.png')
    browser.close()
