"""End-to-end tests for the personal website (docs/01-requirements.md, AC-01 ... AC-15).

Usage:
    python3 tests/e2e_test.py [BASE_URL] [--deployed]
    BASE_URL defaults to http://localhost:8765 (run `python3 -m http.server 8765` inside site/).
    --deployed also runs the checks that need the real Apache server (404 page, HTTPS redirect).
Needs: pip install playwright; a Chrome/Chromium binary (CHROME env var, default /usr/bin/google-chrome);
axe-core (AXE env var, default node_modules/axe-core/axe.min.js).
Writes a results table to stdout and tests/results-<mode>.json. Exit code 1 if a test fails.
"""
import asyncio, json, os, re, subprocess, sys, time
from pathlib import Path
from playwright.async_api import async_playwright

ARGS = [a for a in sys.argv[1:] if not a.startswith('--')]
BASE = (ARGS[0] if ARGS else 'http://localhost:8765').rstrip('/')
DEPLOYED = '--deployed' in sys.argv
CHROME = os.environ.get('CHROME', '/usr/bin/google-chrome')
ROOT = Path(__file__).resolve().parent.parent
AXE = Path(os.environ.get('AXE', ROOT / 'node_modules/axe-core/axe.min.js'))
PAGES = ['index', 'education', 'subjects', 'interests', 'projects', 'plans', 'contact', '404']
LANGS = ['kk', 'ru', 'en']
DICT = {l: json.loads((ROOT / f'site/content/{l}.json').read_text(encoding='utf-8')) for l in LANGS}
results = []


def record(tid, ac, name, ok, evidence):
    results.append({'id': tid, 'ac': ac, 'name': name, 'result': 'SKIP' if ok is None else ('PASS' if ok else 'FAIL'), 'evidence': evidence})


async def page_at(ctx, path, wait=600):
    pg = await ctx.new_page()
    await pg.goto(f'{BASE}/{path}')
    await pg.wait_for_timeout(wait)
    return pg


async def t01_switch_keeps_page(ctx):
    pg = await page_at(ctx, 'subjects.html?lang=en')
    await pg.click('[data-lang=kk]')
    await pg.wait_for_timeout(500)
    lang = await pg.evaluate('document.documentElement.lang')
    title = await pg.title()
    h1 = await pg.text_content('h1')
    nav = await pg.text_content('.site-nav a[href*="education.html"]')
    ok = (lang == 'kk' and title == DICT['kk']['meta']['subjects']['title']
          and h1 == DICT['kk']['subjects']['heading'] and nav == DICT['kk']['nav']['education']
          and '/subjects.html' in pg.url and 'lang=kk' in pg.url)
    record('T01', 'AC-01', 'Language switch keeps the page and changes texts, title, menu and <html lang>', ok,
           f'lang={lang}; title="{title}"; h1="{h1}"; url={pg.url.replace(BASE, "")}')
    await pg.close()


async def t02_language_persists(ctx):
    pg = await page_at(ctx, 'index.html?lang=en')
    await pg.click('[data-lang=ru]')
    await pg.wait_for_timeout(400)
    await pg.goto(f'{BASE}/projects.html')  # no ?lang: must come from localStorage
    await pg.wait_for_timeout(600)
    a = await pg.evaluate('document.documentElement.lang')
    await pg.reload()
    await pg.wait_for_timeout(600)
    b = await pg.evaluate('document.documentElement.lang')
    href = await pg.get_attribute('.site-nav a[href*="plans.html"]', 'href')
    record('T02', 'AC-02', 'Chosen language is kept on another page and after reload', a == b == 'ru' and 'lang=ru' in href,
           f'projects.html without ?lang -> lang={a}; after reload -> {b}; menu link href={href}')
    await pg.close()


async def t03_education(ctx):
    pg = await page_at(ctx, 'index.html?lang=en')
    await pg.click('.site-nav a[href*="education.html"]')
    await pg.wait_for_timeout(600)
    text = await pg.text_content('main')
    u = DICT['en']['education']
    need = [u['university']['name'], u['university']['school'], u['university']['program'], u['university']['year'], u['previous']['name']]
    missing = [n for n in need if n not in text]
    record('T03', 'AC-03', 'Menu -> Education shows KBTU, SITE, program, year, previous school', not missing and pg.url.split('?')[0].endswith('education.html'),
           'all 5 items shown' if not missing else f'missing: {missing}')
    await pg.close()


async def t04_subjects(ctx):
    out = []
    ok = True
    for l in LANGS:
        pg = await page_at(ctx, f'subjects.html?lang={l}')
        cards = await pg.eval_on_selector_all('[data-list="subjects.items"] .story-card',
                                              'els => els.map(e => [e.querySelector("h2").textContent, e.querySelector("p").textContent.length])')
        text = await pg.text_content('main')
        grades = re.findall(r'\b(GPA|[A-F][+-]?\s*\(\d|\d{2,3}\s*/\s*100)\b', text)
        good = len(cards) == len(DICT[l]['subjects']['items']) and all(t and n > 20 for t, n in cards) and not grades
        ok &= good
        out.append(f'{l}: {len(cards)} cards')
        await pg.close()
    record('T04', 'AC-04', 'Every subject has a title and description; no grades', ok, '; '.join(out) + '; no grade patterns')


async def t05_external_links(ctx):
    bad, count = [], 0
    for p in ['projects', 'contact']:
        for l in LANGS:
            pg = await page_at(ctx, f'{p}.html?lang={l}')
            links = await pg.eval_on_selector_all('a[data-external]', 'els => els.map(a => [a.href, a.target, a.rel, a.querySelector(".visually-hidden")?.textContent || ""])')
            for href, target, rel, hidden in links:
                count += 1
                if not href.startswith('https://') or target != '_blank' or 'noopener' not in rel or 'noreferrer' not in rel or DICT[l]['ui']['newTab'] not in hidden:
                    bad.append(href)
            await pg.close()
    record('T05', 'AC-05', 'External links: https, new tab, rel="noopener noreferrer", hidden "(opens in a new tab)"', not bad and count > 0,
           f'{count} links checked on projects/contact x 3 languages' + (f'; bad: {bad}' if bad else ''))


async def t06_form_validation(ctx):
    pg = await page_at(ctx, 'contact.html?lang=kk')
    posts = []
    pg.on('request', lambda r: posts.append(r.url) if r.method == 'POST' else None)
    await pg.fill('#email', 'not-an-email')
    await pg.fill('#message', 'short')
    await pg.click('button[type=submit]')
    await pg.wait_for_timeout(300)
    e = DICT['kk']['contact']['form']['errors']
    errs = [await pg.text_content(f'#{f}-error') for f in ['name', 'email', 'message']]
    invalid = await pg.eval_on_selector_all('[aria-invalid="true"]', 'els => els.map(e => e.id)')
    focused = await pg.evaluate('document.activeElement.id')
    summary = await pg.is_visible('[data-form-summary]')
    ok = errs == [e['nameRequired'], e['emailInvalid'], e['messageLength']] and invalid == ['name', 'email', 'message'] and focused == 'name' and summary and not posts
    record('T06', 'AC-06', 'Invalid form: localized error under each field, aria-invalid, focus on first error, nothing sent', ok,
           f'errors (kk)={errs}; aria-invalid={invalid}; focus={focused}; POST requests={len(posts)}')
    await pg.close()


async def t07_form_send(ctx):
    out, ok = [], True
    for status_code, expect in [(200, 'success'), (500, 'failure')]:
        pg = await ctx.new_page()
        posts = []

        def make_handler(code):
            async def handler(route):
                posts.append(route.request.post_data)
                await route.fulfill(status=code, body='{"ok":true}' if code == 200 else '{"error":"x"}',
                                    headers={'content-type': 'application/json', 'access-control-allow-origin': '*'})
            return handler
        await pg.route('https://formspree.io/**', make_handler(status_code))
        await pg.goto(f'{BASE}/contact.html?lang=en')
        await pg.wait_for_timeout(500)
        await pg.click('[data-lang=ru]')  # a language switch must not duplicate the submit handler (DEF-02)
        await pg.wait_for_timeout(300)
        await pg.fill('#name', 'Test Visitor')
        await pg.fill('#email', 'visitor@example.com')
        await pg.fill('#message', 'Hello Elza, this is an automated test message.')
        await pg.click('button[type=submit]')
        await pg.wait_for_timeout(800)
        sel = '[data-form-status]' if expect == 'success' else '[data-form-alert]'
        shown = await pg.text_content(sel)
        good = shown == DICT['ru']['contact']['form'][expect] and len(posts) == 1
        ok &= good
        out.append(f'HTTP {status_code}: "{shown[:40]}..." POSTs={len(posts)}')
        await pg.close()
    record('T07', 'AC-07', 'Valid form: one request; success message, or failure message with alternatives (mocked Formspree)', ok, '; '.join(out))


async def t08_privacy_link(ctx):
    bad = []
    for p in PAGES[:-1]:
        pg = await page_at(ctx, f'{p}.html?lang=en')
        await pg.click('.site-footer a[href*="contact.html"]')
        await pg.wait_for_timeout(900)
        box = await pg.evaluate("(() => { const r = document.getElementById('privacy').getBoundingClientRect(); return [Math.round(r.top), innerHeight]; })()")
        if '/contact.html' not in pg.url or '#privacy' not in pg.url or not (0 <= box[0] < box[1]):
            bad.append(f'{p}: top={box[0]}')
        await pg.close()
    record('T08', 'AC-08', 'Footer "Privacy" link on every page opens the privacy section in view', not bad,
           '7 pages: privacy section top inside the viewport' if not bad else f'problems: {bad}')


async def t09_mobile(browser):
    ctx = await browser.new_context(viewport={'width': 360, 'height': 780}, is_mobile=True, has_touch=True)
    scroll, small = [], []
    for p in PAGES:
        for l in LANGS:
            pg = await page_at(ctx, f'{p}.html?lang={l}', 400)
            sw = await pg.evaluate("document.body.style.overflowX='visible', document.documentElement.scrollWidth")
            if sw > 360:
                scroll.append(f'{p}/{l}:{sw}')
            if l == 'kk':
                tiny = await pg.evaluate("[...document.querySelectorAll('a, button, input, textarea')].filter(e => { const r = e.getBoundingClientRect(); return r.width && r.height && !e.closest('.form__hp') && !e.classList.contains('skip-link') && (r.height < 44 || r.width < 44); }).map(e => (e.className || e.tagName) + ':' + Math.round(e.getBoundingClientRect().height))")
                small += [f'{p}:{t}' for t in tiny]
            await pg.close()
    pg = await page_at(ctx, 'index.html?lang=kk')
    await pg.tap('.menu-btn')
    await pg.wait_for_timeout(200)
    opened = await pg.get_attribute('.menu-btn', 'aria-expanded') == 'true' and await pg.is_visible('.site-nav a[href*="contact.html"]')
    await pg.close()
    await ctx.close()
    record('T09', 'AC-09', '360 px: no horizontal scroll (8 pages x 3 languages), menu opens by tap, targets >= 44 px', not scroll and not small and opened,
           f'horizontal scroll: {scroll or "none"}; small targets: {small or "none"}; menu opened: {opened}')


async def t10_keyboard(browser):
    ctx = await browser.new_context(viewport={'width': 800, 'height': 800})
    pg = await page_at(ctx, 'index.html?lang=en')
    await pg.keyboard.press('Tab')
    first = await pg.evaluate('document.activeElement.className')
    outline = await pg.evaluate('getComputedStyle(document.activeElement).outlineStyle + " " + getComputedStyle(document.activeElement).top')
    await pg.keyboard.press('Enter')
    await pg.wait_for_timeout(200)
    in_main = await pg.evaluate('document.activeElement.id')
    await pg.focus('.menu-btn')
    await pg.keyboard.press('Enter')
    await pg.wait_for_timeout(200)
    menu = await pg.get_attribute('.menu-btn', 'aria-expanded')
    await pg.keyboard.press('Escape')
    await pg.focus('[data-lang=kk]')
    await pg.keyboard.press('Space')
    await pg.wait_for_timeout(500)
    lang = await pg.evaluate('document.documentElement.lang')
    ring = await pg.evaluate('(() => { const s = getComputedStyle(document.activeElement); return s.outlineStyle + " " + s.outlineWidth; })()')
    alt = await pg.get_attribute('.polaroid__photo', 'alt')
    ok = 'skip-link' in first and in_main == 'main' and menu == 'true' and lang == 'kk' and ring.startswith('solid') and alt == DICT['kk']['home']['photoAlt']
    record('T10', 'AC-10', 'Keyboard: skip link first, Enter moves to main, menu (Enter) and language (Space) work, visible focus, alt translated', ok,
           f'first Tab: {first}; after Enter focus=#{in_main}; menu expanded={menu}; Space on ҚАЗ -> lang={lang}; focus ring={ring}; alt(kk)="{alt[:30]}..."')
    await ctx.close()


async def t11_new_item_from_json(ctx):
    pg = await ctx.new_page()
    data = json.loads(json.dumps(DICT['en']))
    data['interests']['achievements'].append({'id': 'test-item', 'title': 'TEST ACHIEVEMENT', 'text': 'Added only in JSON.'})
    await pg.route('**/content/en.json', lambda r: r.fulfill(status=200, body=json.dumps(data), headers={'content-type': 'application/json'}))
    await pg.goto(f'{BASE}/interests.html?lang=en')
    await pg.wait_for_timeout(600)
    shown = 'TEST ACHIEVEMENT' in (await pg.text_content('main'))
    record('T11', 'AC-11', 'A new achievement added only to the JSON appears without HTML/CSS changes', shown, f'item rendered: {shown}')
    await pg.close()


def t12_checker():
    r = subprocess.run(['node', 'tools/check-i18n.mjs'], cwd=ROOT, capture_output=True, text=True)
    record('T12', 'AC-12', 'Translation and content checker (tools/check-i18n.mjs)', r.returncode == 0, r.stdout.strip())


async def t13_404(ctx):
    if DEPLOYED:
        out, ok = [], True
        for path in ['no-such-page?lang=ru', 'a/b/c?lang=kk']:
            pg = await ctx.new_page()
            resp = await pg.goto(f'{BASE}/{path}')
            await pg.wait_for_timeout(1200)
            lang = path.split('lang=')[1]
            h1 = await pg.text_content('h1')
            css = await pg.evaluate("getComputedStyle(document.body).backgroundColor")
            good = resp.status == 404 and h1 == DICT[lang]['notFound']['heading'] and css == 'rgb(255, 245, 228)'
            ok &= good
            out.append(f'/{path}: HTTP {resp.status}, h1="{h1}", styled={css == "rgb(255, 245, 228)"}')
            await pg.close()
        record('T13', 'AC-13', '404 page for wrong addresses (also nested), in the chosen language, with link home', ok, '; '.join(out))
    else:
        pg = await page_at(ctx, '404.html?lang=ru')
        h1 = await pg.text_content('h1')
        link = await pg.get_attribute('[data-notfound-link]', 'href')
        record('T13', 'AC-13', '404 page content and link home (local; server rule checked on the deployed site)', h1 == DICT['ru']['notFound']['heading'] and 'index.html' in link,
               f'h1="{h1}"; link={link}')
        await pg.close()


async def t14_https(ctx):
    if not DEPLOYED:
        record('T14', 'AC-14', 'HTTP -> HTTPS redirect, no mixed content', None, 'deployed-site test only')
        return
    pg = await ctx.new_page()
    insecure = []
    pg.on('request', lambda r: insecure.append(r.url) if r.url.startswith('http://') and 'free.nf' not in r.url else None)
    await pg.goto(BASE.replace('https://', 'http://') + '/index.html')
    await pg.wait_for_timeout(1500)
    record('T14', 'AC-14', 'HTTP -> HTTPS redirect, no mixed content', pg.url.startswith('https://') and not insecure,
           f'http:// opened -> {pg.url}; insecure requests: {insecure or "none"}')
    await pg.close()


async def t15_load_error(ctx):
    pg = await ctx.new_page()
    blocked = {'on': True}

    async def handler(route):
        if blocked['on']:
            await route.abort()
        else:
            await route.continue_()
    await pg.route('**/content/kk.json', handler)
    await pg.goto(f'{BASE}/education.html?lang=kk')
    await pg.wait_for_timeout(600)
    box = await pg.is_visible('.load-error')
    msg = await pg.text_content('.load-error__text')
    box_lang = await pg.get_attribute('.load-error', 'lang')
    blocked['on'] = False
    await pg.click('.load-error__retry')
    await pg.wait_for_timeout(700)
    after = await pg.text_content('h1')
    hidden = not await pg.is_visible('.load-error')
    ok = box and box_lang == 'kk' and after == DICT['kk']['education']['heading'] and hidden
    record('T15', 'AC-15', 'Texts fail to load -> message + "Try again"; retry recovers', ok,
           f'message shown={box} (lang={box_lang}): "{msg[:40]}..."; after retry h1="{after}", message hidden={hidden}')
    await pg.close()


async def t16_axe(browser):
    axe = AXE.read_text()
    found = {}
    for w in [375, 1280]:
        ctx = await browser.new_context(viewport={'width': w, 'height': 800})
        pg = await ctx.new_page()
        for p in PAGES:
            for l in LANGS:
                await pg.goto(f'{BASE}/{p}.html?lang={l}')
                await pg.wait_for_timeout(700)
                await pg.add_script_tag(content=axe)
                v = await pg.evaluate("axe.run(document, {runOnly: ['wcag2a','wcag2aa','wcag21aa','wcag22aa','best-practice']}).then(r => r.violations.map(v => v.id + '(' + v.impact + ')'))")
                for x in v:
                    found.setdefault(x, []).append(f'{p}/{l}/{w}')
        await ctx.close()
    record('T16', 'NFR-03', 'axe-core WCAG 2.2 AA + best practice: 8 pages x 3 languages x 2 widths', not found,
           '48 page runs, 0 violations' if not found else json.dumps(found)[:300])


async def t17_utf8_fonts(ctx):
    pg = await page_at(ctx, 'subjects.html?lang=kk', 1200)
    charset = await pg.evaluate('document.characterSet')
    kk_text = await pg.text_content('main')
    letters = [c for c in 'әғқңөұүһі' if c in kk_text.lower()]
    fonts = await pg.evaluate("Promise.all([document.fonts.load('600 32px \"Cormorant Garamond\"', 'ӘҒҚҢӨҰҮҺІ'), document.fonts.load('16px Montserrat', 'әғқңөұүһі')]).then(r => r.map(x => x.length))")
    ok = charset == 'UTF-8' and len(letters) >= 7 and all(n > 0 for n in fonts)
    record('T17', 'T5', 'UTF-8 and Kazakh letters rendered with the self-hosted fonts', ok,
           f'charset={charset}; Kazakh letters on page: {"".join(letters)}; font faces loaded for Kazakh text: {fonts}')
    await pg.close()


async def t18_weight(browser):
    ctx = await browser.new_context(viewport={'width': 1280, 'height': 800})
    pg = await ctx.new_page()
    sizes = []
    pg.on('response', lambda r: sizes.append(r))
    await pg.goto(f'{BASE}/index.html?lang=en')
    await pg.wait_for_timeout(1500)
    total = 0
    for r in sizes:
        try:
            total += len(await r.body())
        except Exception:
            pass
    photo = (ROOT / 'site/assets/img/elza-portrait.webp').stat().st_size
    record('T18', 'NFR-06', 'Home page weight < 1 MB, photo <= 150 KB', total < 1_000_000 and photo <= 150_000,
           f'{len(sizes)} requests, {total / 1024:.0f} KB transferred (uncompressed); photo {photo / 1024:.0f} KB WebP')
    await ctx.close()


async def t19_reduced_motion(browser):
    ctx = await browser.new_context(reduced_motion='reduce')
    pg = await page_at(ctx, 'index.html?lang=en')
    anim = await pg.evaluate("getComputedStyle(document.querySelector('.petal')).animationName")
    op = await pg.evaluate("getComputedStyle(document.querySelector('.fade-in')).opacity")
    record('T19', 'NFR-03', 'prefers-reduced-motion: no floating petals, content visible at once', anim == 'none' and op == '1', f'animation={anim}; card opacity={op}')
    await ctx.close()


async def main():
    started = time.strftime('%Y-%m-%d %H:%M:%S')
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=CHROME, args=['--no-sandbox'])
        ctx = await browser.new_context(viewport={'width': 1280, 'height': 900})
        tests = [(t01_switch_keeps_page, ctx), (t02_language_persists, ctx), (t03_education, ctx), (t04_subjects, ctx),
                 (t05_external_links, ctx), (t06_form_validation, ctx), (t07_form_send, ctx), (t08_privacy_link, ctx),
                 (t09_mobile, browser), (t10_keyboard, browser), (t11_new_item_from_json, ctx), (t12_checker, None),
                 (t13_404, ctx), (t14_https, ctx), (t15_load_error, ctx), (t16_axe, browser), (t17_utf8_fonts, ctx),
                 (t18_weight, browser), (t19_reduced_motion, browser)]
        for test, arg in tests:
            try:
                if arg is None:
                    test()
                else:
                    await test(arg)
            except Exception as error:  # a crashing test is a failed test, the run continues
                tid = 'T' + test.__name__[1:3]
                record(tid, '?', test.__name__, False, f'exception: {str(error).splitlines()[0][:200]}')
        version = browser.version
        await browser.close()
    mode = 'deployed' if DEPLOYED else 'local'
    out = {'base': BASE, 'mode': mode, 'started': started, 'browser': f'Chrome {version}', 'results': results}
    (ROOT / f'tests/results-{mode}.json').write_text(json.dumps(out, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'{BASE} ({mode}) {started} Chrome {version}')
    for r in results:
        print(f"{r['id']} {r['ac']:7} {r['result']} | {r['name']}\n      {r['evidence']}")
    failed = [r for r in results if r['result'] == 'FAIL']
    print(f'\n{len(results) - len(failed)} passed or skipped, {len(failed)} failed')
    sys.exit(1 if failed else 0)


asyncio.run(main())
