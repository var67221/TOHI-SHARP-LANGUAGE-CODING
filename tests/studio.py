"""Offline Studio smoke test. Run from the repository root."""
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=which("chromium"))
    for lang in ("ar", "en"):
        page = browser.new_page(viewport={"width": 390, "height": 800})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.route("https://studio.test/**", lambda route: route.fulfill(path=Path("studio/index.html")))
        page.goto("https://studio.test/?lang=" + lang)
        assert page.evaluate("document.documentElement.lang") == lang
        page.wait_for_function("!document.querySelector('#png').disabled")
        assert page.evaluate("document.body.scrollWidth <= innerWidth")
        assert page.evaluate("""Object.keys(EX).every(k =>
          !!TOHI.compileBytecode(TOHI.parseProgram(exampleSource(k))).functions.length)""")
        page.click("#menu summary")
        page.click("#exportNative")
        with page.expect_download() as download:
            page.click("#nativeSave")
        assert download.value.path().read_bytes()[:4] == b"\x7fELF"
        page.set_viewport_size({"width": 1280, "height": 800})
        page.evaluate("setCode('SAY 123')")
        page.click("#language")
        page.wait_for_function("lang => document.documentElement.lang !== lang", arg=lang)
        assert page.locator("#code").input_value() == "SAY 123"
        page.click("#run")
        page.wait_for_function("term.textContent.includes('123')")
        assert not errors, errors
        page.close()
    browser.close()
print("Both locales passed")
