"""Проверка ZIP на макете листа 10.133 с CSS и шрифтами из архива системы."""

import json
import mimetypes
import shutil
import sys
from zipfile import ZipFile

from playwright.sync_api import sync_playwright


ORIGIN = "https://sheet.test/"


def tracker(name):
    pips = "".join(f'<a role="radio">{i}</a>' for i in range(-12, 5))
    return f"""
    <div data-testid="pool-tracker" style="display:grid;grid-template-columns:[start] repeat(4,1fr) [end]">
      <h2 style="grid-column:start/end"><a role="button">{name}</a></h2>
      <div role="radiogroup" aria-label="{name}" style="grid-column:start/end;display:grid;grid-template-columns:subgrid">
        {pips}
      </div>
    </div>"""


def fixture(entry):
    return f"""<!doctype html><meta charset="utf-8">
    <link rel="stylesheet" href="/system/fonts/fontsource.css">
    <link rel="stylesheet" href="/system/investigator.css">
    <script>
      const hooks = {{}}, sheet = {{}};
      const Hooks = {{on: (key, fn) => hooks[key] = fn, once: () => {{}}}};
      const game = {{system: {{id: "investigator"}}, i18n: {{lang: "ru"}}}};
    </script>
    <script type="module" src="/{entry}"></script>
    <main class="investigator sheet actor">
      <div data-inv-theme="nice" class="inv-sheet-root" style="--inv-base-size:16px;--inv-display-caps:small-caps;
        --inv-display-family:'Saira',serif;--inv-display-weight:600;--inv-display-stretch:condensed;--inv-display-scale:1.2">
        <div id="pools" class="inv-region" style="width:10em;display:flex;flex-direction:column;overflow:auto">
          {tracker("Здоровье")}{tracker("Самообладание")}
        </div>
        <div><div class="inv-default-input-grid">
          <label for="a">Мотив</label><div><a data-inv-clickable draggable="true">Create</a></div>
          <label for="b">Прежний покровитель</label><div><a data-inv-clickable draggable="true" data-item-id="1">Create</a></div>
        </div></div>
      </div>
    </main>"""


def check(page, module, system):
    manifest = json.loads(module.read("module.json"))

    def serve(route):
        path = route.request.url.removeprefix(ORIGIN)
        if not path:
            return route.fulfill(content_type="text/html; charset=utf-8", body=fixture(manifest["esmodules"][0]))
        archive = system if path.startswith("system/") else module
        path = path.removeprefix("system/")
        if path not in archive.namelist():
            return route.abort()
        route.fulfill(content_type=mimetypes.guess_type(path)[0], body=archive.read(path))

    page.route("**/*", serve)
    page.goto(ORIGIN)
    page.evaluate("document.fonts.ready")
    pools = page.locator("#pools")
    assert pools.evaluate("el => el.scrollWidth > el.clientWidth"), "Исходная обрезка не воспроизвелась"
    for path in manifest["styles"]:
        page.add_style_tag(url=ORIGIN + path)
    for size in (14, 16, 18, 20):
        pools.evaluate("(el, size) => el.style.fontSize = size + 'px'", size)
        for gutter in ("auto", "stable"):
            pools.evaluate("(el, value) => el.style.scrollbarGutter = value", gutter)
            assert pools.evaluate("el => el.scrollWidth <= el.clientWidth")
            headings = pools.locator("h2 a")
            assert headings.evaluate_all("links => links.every(a => a.getClientRects().length === 1)")
            health, stability = headings.evaluate_all("links => links.map(a => parseFloat(getComputedStyle(a).fontSize))")
            assert health == stability
            width = pools.locator("[role=radiogroup]").last.evaluate("el => el.clientWidth")
            assert 0.12 * width < stability <= 1.2 * size
            assert pools.locator("[role=radio]").evaluate_all("p => new Set(p.map(n => n.offsetLeft)).size === 4")
    print("Здоровье и Самообладание одного размера, по одной строке и четыре столбца на шкалу")

    buttons = page.locator(".inv-default-input-grid a")
    page.evaluate("""() => {
      window.root = document.querySelector("main");
      window.fields = root.querySelector(".inv-default-input-grid");
      window.original = fields.innerHTML;
      hooks.renderPCSheetClass(sheet, root);
    }""")
    assert buttons.all_text_contents() == ["Создать", "Create"]
    page.evaluate("fields.innerHTML = original")
    assert buttons.all_text_contents() == ["Создать", "Create"]
    page.evaluate("hooks.closePCSheetClass(sheet); fields.innerHTML = original")
    assert buttons.all_text_contents() == ["Create", "Create"]
    page.evaluate("game.i18n.lang = 'en'; hooks.renderPCSheetClass(sheet, root)")
    assert buttons.all_text_contents() == ["Create", "Create"]
    print("Переводятся только кнопки пустых полей на русском листе")


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Для проверки запустите Python без флага -O")
    with sync_playwright() as pw, ZipFile("dist/foundry-gumshoe-ru.zip") as mod, ZipFile(sys.argv[1]) as src:
        with pw.chromium.launch(executable_path=shutil.which("chromium")) as browser:
            check(browser.new_page(), mod, src)
