"""Build published-only, locale-specific indexes for the supplied UI search."""
from pathlib import Path
import json

site = Path(__file__).resolve().parents[1] / 'site'
entries = json.loads((site / 'data/content.json').read_text())['entries']
labels = {'article': ('Yazı', 'Writing'), 'project': ('Proje', 'Project'), 'note': ('Not', 'Note')}
routes = {'article': 'writing', 'project': 'projects', 'note': 'notes'}
for lang in ('tr', 'en'):
    index = [dict(
        t=e['title'],
        u=f"/{lang}/{routes[e['type']]}/{e['slug']}/",
        k=labels[e['type']][lang == 'en'],
        s=e['description'] + ' ' + ' '.join(e.get('tags', [])),
    ) for e in entries if e['locale'] == lang and e['status'] == 'published']
    (site / lang / 'search-index.js').write_text(
        '// Published content only; generated from data/content.json.\nwindow.LOS_INDEX = '
        + json.dumps(index, ensure_ascii=False, indent=2) + ';\n'
    )
