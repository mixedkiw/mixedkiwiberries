"""Собирает резюме в pdf — копию широкой (компьютерной) версии сайта, со всем фоном и эффектами.
По файлу на направление и язык, каждый — одна страница во всю высоту сайта:

    files/resume-pm-<язык>.pdf   — открыта вкладка «проджект-менеджмент»
    files/resume-art-<язык>.pdf  — открыта вкладка «арт»
    (языки: ru, en, de; при скачивании файлы получают имена из data-file-* у кнопки в шапке)

После правок сайта просто запусти скрипт заново:

    pip install playwright pillow img2pdf && playwright install chromium
    python tools/make_pdf.py
"""
from io import BytesIO
from pathlib import Path

import img2pdf
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "files"
OUT.mkdir(exist_ok=True)
WIDTH = 1280                                  # ширина «компьютерной» версии
SCALE = 2                                     # чёткость: 2 = как на ретина-экране
TRACKS = {"pm": "#tab-1", "art": "#tab-2"}    # направление → кнопка-вкладка

# Сайт снимается как картинка, а не печатается: так сохраняются размытие стекла, маски, фон и «жизнь».
# Кнопки шапки в pdf не нужны — прячем их.
HIDE = ".topbar__actions{visibility:hidden!important} *{animation:none!important;transition:none!important}"

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport={"width": WIDTH, "height": 900}, device_scale_factor=SCALE)
    for lang in ("ru", "en", "de"):
        for track, tab in TRACKS.items():
            page.goto((ROOT / "index.html").as_uri() + f"?lang={lang}")
            page.add_style_tag(content=HIDE)
            page.evaluate("document.fonts.ready")
            page.click(tab)
            page.evaluate("window.scrollTo(0, 0)")
            page.wait_for_timeout(1200)                # фигуры «жизни» успевают разлететься
            png = page.screenshot(full_page=True)
            img = Image.open(BytesIO(png)).convert("RGB")
            buf = BytesIO(); img.save(buf, "JPEG", quality=88)
            w, h = img.size                            # размер листа = размер сайта (в точках при 96 dpi)
            layout = img2pdf.get_fixed_dpi_layout_fun((96 * SCALE, 96 * SCALE))
            target = OUT / f"resume-{track}-{lang}.pdf"
            target.write_bytes(img2pdf.convert(buf.getvalue(), layout_fun=layout))
            print("ok:", target.relative_to(ROOT), f"{w // SCALE}×{h // SCALE}px")
    browser.close()
