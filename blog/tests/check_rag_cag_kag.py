"""Check source preservation, metadata, feeds and unchanged existing content."""
from pathlib import Path
import hashlib
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'
hashes = json.loads((ROOT / 'tests/source-hashes.json').read_text())
entries = json.loads((SITE / 'data/content.json').read_text())['entries']
new = [e for e in entries if e['slug'] == 'rag-cag-kag']
assert len(new) == 2
assert {e['locale'] for e in new} == {'tr', 'en'}
for entry in new:
    lang = entry['locale']
    other = 'en' if lang == 'tr' else 'tr'
    page = (SITE / lang / 'writing/rag-cag-kag/index.html').read_text()
    body = re.search(r'<main>\n(.*?)\n</main>', page, re.S).group(1)
    assert hashlib.sha256(body.encode()).hexdigest() == hashes['bodies'][lang], f'{lang}: body changed'
    assert 'datetime="2026-12-19"' in body
    assert entry['date'] in page
    assert entry['title'] in page and entry['description'] in page
    assert entry['translation'] == {'locale': other, 'slug': 'rag-cag-kag'}
    assert not any(key in entry for key in ('series', 'part'))
    assert f'hreflang="{other}"' in page
    assert f'href="/{other}/writing/rag-cag-kag/" hreflang="{other}"' in page
    assert page.index('/site.css') < page.index('/posts/rag-cag-kag/charts.css') < page.index('/posts/rag-cag-kag/article.css')
    assert page.index(f'/{lang}/search-index.js') < page.index('src="/site.js"')
    assert '/assets/site.js' not in page, 'Do not replace the supplied HTML with structured content'
    for src in re.findall(r'(?:src|href)="(/[^"#]*)"', page):
        path = SITE / src.lstrip('/')
        if src.endswith('/'):
            path /= 'index.html'
        assert path.exists(), f'Broken local link: {src}'
assert hashlib.sha256((SITE / 'posts/rag-cag-kag/charts.css').read_bytes()).hexdigest() == hashes['charts']
for file, expected in hashes['ui'].items():
    assert hashlib.sha256((SITE / file).read_bytes()).hexdigest() == expected, f'Supplied UI changed: {file}'
for lang in ('tr', 'en'):
    script = (SITE / lang / 'search-index.js').read_text()
    index = json.loads(script.split('window.LOS_INDEX = ', 1)[1].removesuffix(';\n'))
    published = [e for e in entries if e['locale'] == lang and e['status'] == 'published']
    assert len(index) == len(published)
    assert all(item['u'].startswith(f'/{lang}/') for item in index)
    assert sum(item['u'] == f'/{lang}/writing/rag-cag-kag/' for item in index) == 1

for lang, feed_path in [('tr', 'rss.xml'), ('tr', 'tr/rss.xml'), ('en', 'en/rss.xml')]:
    channel = ET.parse(SITE / feed_path).getroot().find('channel')
    assert channel.findtext('language') == lang
    links = [item.findtext('link') for item in channel.findall('item')]
    assert all(f'/{lang}/' in link for link in links)
    assert links.count(f'https://letsoptimizesomething.blog/{lang}/writing/rag-cag-kag/') == 1

ns = {'s': 'http://www.sitemaps.org/schemas/sitemap/0.9', 'x': 'http://www.w3.org/1999/xhtml'}
nodes = ET.parse(SITE / 'sitemap.xml').getroot().findall('s:url', ns)
for lang in ('tr', 'en'):
    matches = [node for node in nodes if node.findtext('s:loc', namespaces=ns) == f'https://letsoptimizesomething.blog/{lang}/writing/rag-cag-kag/']
    assert len(matches) == 1
    assert {link.get('hreflang') for link in matches[0].findall('x:link', ns)} == {'tr', 'en'}

# Compare against the captured live site, not the stale recovered local copy.
baseline = json.loads((ROOT / 'tests/production-baseline.json').read_text())
old_entries = [e for e in entries if e['slug'] != 'rag-cag-kag']
assert hashlib.sha256(json.dumps(old_entries, ensure_ascii=False, sort_keys=True).encode()).hexdigest() == baseline['entries_sha256']
for path, digest in baseline['files'].items():
    if path in ('data/content.json', 'rss.xml', 'sitemap.xml'):
        continue
    assert hashlib.sha256((SITE / path).read_bytes()).hexdigest() == digest, f'Live page or asset changed: {path}'
rss_guids = {item.findtext('guid') for item in ET.parse(SITE / 'rss.xml').getroot().findall('channel/item')}
assert set(baseline['rss_guids']) <= rss_guids
assert set(baseline['sitemap_locs']) <= {node.findtext('s:loc', namespaces=ns) for node in nodes}
assert not (ROOT / '_incoming').exists()
print('RAG/CAG/KAG CHECK OK: exact sources, locale feeds/search, sitemap, all live pages/assets/entries preserved')
