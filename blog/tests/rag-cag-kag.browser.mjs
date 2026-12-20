import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

// Use the pinned package, or an existing installation without adding dependencies.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ? pathToFileURL(process.env.PLAYWRIGHT_MODULE).href : 'playwright');
const base = process.env.BLOG_TEST_URL || 'http://127.0.0.1:8765';
const browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } : {}) });
await mkdir('test-results', { recursive: true });
try {
  for (const lang of ['tr', 'en']) {
    for (const theme of ['light', 'dark']) {
      for (const width of [1440, 375]) {
        const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, permissions: ['clipboard-read', 'clipboard-write'] });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('response', response => { if (response.url().startsWith(base) && response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
        // The page remains functional without the optional remote fonts.
        await page.route('https://fonts.googleapis.com/**', route => route.abort());
        await page.route('https://fonts.gstatic.com/**', route => route.abort());
        await page.goto(`${base}/${lang}/writing/rag-cag-kag/`);
        assert.equal(await page.locator('[data-toc] a').count(), await page.locator('.prose h2').count());
        assert.ok(await page.locator('[data-toc] a').count() > 0);
        assert.equal(await page.locator('.track.na em').textContent(), lang === 'tr' ? 'sığmadı, koşmadı' : 'did not fit, not run');
        assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), theme === 'dark' ? 'rgb(13, 20, 22)' : 'rgb(255, 255, 255)');
        const geometry = await page.evaluate(() => ({
          pageOverflow: document.documentElement.scrollWidth > innerWidth,
          chartOverflow: [...document.querySelectorAll('figure.chart')].some(el => el.scrollWidth > el.clientWidth + 1 || el.getBoundingClientRect().right > innerWidth),
          unreadableLabel: [...document.querySelectorAll('.track.na em')].some(el => el.getBoundingClientRect().height > el.parentElement.clientHeight + 1),
        }));
        assert.deepEqual(geometry, { pageOverflow: false, chartOverflow: false, unreadableLabel: false });
        const code = await page.locator('.code code').textContent();
        await page.getByRole('button', { name: lang === 'tr' ? 'Kopyala' : 'Copy', exact: true }).click();
        await page.getByRole('button', { name: lang === 'tr' ? 'Kopyalandı' : 'Copied', exact: true }).waitFor();
        assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code);
        await page.locator('[data-theme-toggle]').click();
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme === 'dark' ? 'light' : 'dark');
        await page.reload();
        assert.equal(await page.locator('html').getAttribute('data-theme'), theme === 'dark' ? 'light' : 'dark');
        await page.locator('[data-theme-toggle]').click();
        await page.locator('[data-toc] a').first().click();
        assert.equal(new URL(page.url()).hash, `#${lang}-b1`);
        await page.locator('[data-search]').click();
        const search = page.getByRole('searchbox', { name: lang === 'tr' ? 'Ara' : 'Search', exact: true });
        await search.fill(lang === 'tr' ? 'bilgi grafiği kazandı' : 'knowledge graph won');
        const result = page.locator(`dialog.k a[href="/${lang}/writing/rag-cag-kag/"]`);
        await result.waitFor();
        assert.equal(await page.locator(`dialog.k a:not([href^="/${lang}/"])`).count(), 0);
        const otherLang = lang === 'tr' ? 'en' : 'tr';
        assert.equal(await page.locator(`dialog.k a[href^="/${otherLang}/"]`).count(), 0);
        await page.keyboard.press('Escape');
        await page.keyboard.press('Control+k');
        await search.waitFor();
        await page.keyboard.press('Escape');
        await page.locator('h1').click();
        await page.keyboard.press('/');
        await search.waitFor();
        await page.keyboard.press('Escape');
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({ path: `test-results/${lang}-${theme}-${width}.png`, fullPage: true });
        assert.deepEqual(errors, []);
        const source = await readFile(`site/${lang}/writing/rag-cag-kag/index.html`, 'utf8');
        assert.ok(source.includes('datetime="2026-12-19"'));
        await context.close();
        console.log(`PASS ${lang} ${theme} ${width}px: TOC, copy, themes, charts, locale search and shortcuts`);
      }
    }
    // Existing listing renderer must include only this locale's new entry.
    const page = await browser.newPage();
    await page.goto(`${base}/${lang}/writing/`);
    await page.locator(`a.archive-row[href="/${lang}/writing/rag-cag-kag/"]`).waitFor();
    const other = lang === 'tr' ? 'en' : 'tr';
    assert.equal(await page.locator(`a.archive-row[href="/${other}/writing/rag-cag-kag/"]`).count(), 0);
    await page.goto(`${base}/${lang}/`);
    await page.locator(`a.featured-row[href="/${lang}/writing/rag-cag-kag/"]`).waitFor();
    assert.equal(await page.locator(`a.featured-row[href="/${other}/writing/rag-cag-kag/"]`).count(), 0);
    await page.close();
    console.log(`PASS ${lang} home and writing lists: locale isolation`);
  }
  // Existing production articles, especially the newer Council post, must still render.
  const entries = JSON.parse(await readFile('site/data/content.json', 'utf8')).entries;
  const page = await browser.newPage();
  for (const entry of entries.filter(e => e.type === 'article' && e.status === 'published' && e.slug !== 'rag-cag-kag')) {
    await page.goto(`${base}/${entry.locale}/writing/${entry.slug}/`);
    await page.waitForFunction(() => document.querySelector('[data-detail-body]')?.children.length > 0);
    assert.equal(await page.locator('[data-detail-title]').textContent(), entry.title);
    assert.equal(await page.locator('body.data-error').count(), 0);
  }
  await page.close();
  console.log('PASS existing live articles: titles and bodies render, including Council Ablation');
} finally { await browser.close(); }
