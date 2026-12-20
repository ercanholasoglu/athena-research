# Let's Optimize Something

Static blog source under `athena-research/blog/`. The initial recovery from
`Desktop/atropos/site` was stale. Before deployment on 2026-12-20, it was replaced
with a snapshot of the live site at https://letsoptimizesomething.blog so existing
articles (including Council Ablation) are preserved. `tests/production-baseline.json`
records the 107 public page/asset hashes, existing content digest, feed GUIDs
and sitemap URLs used to verify this. No automatic deployment workflow is enabled.

The site is plain static HTML. `site/data/content.json` contains entry metadata
and structured article bodies. `site/assets/site.js` renders locale-specific
home and writing lists and most existing article bodies. HTML routes live under
`site/{tr,en}/writing/<slug>/index.html`. There is no Markdown frontmatter or
build step. `site/rss.xml` is the existing Turkish feed; `site/sitemap.xml`
contains routes and translation pairs.

Run `bash scripts/check_blog.sh` to validate content metadata and translations.
For local preview, run `python3 -m http.server 8765 --directory site`.

Existing live page content and design are preserved byte for byte. Only the two
new articles load the new UI. Metadata, feeds, search indexes and sitemap include
the new entries alongside the existing production entries. Production baseline
checks prevent replacing current articles with the stale initial recovery.

The RAG/CAG/KAG pages use the supplied HTML bodies. At the user's later request,
first-person author language was revised to passive voice in both languages,
including headings, summaries, feeds and search descriptions. All numeric tokens,
figures, tables, code and chart CSS remain unchanged. `tests/source-hashes.json`
retains the original body hashes alongside the current approved revision hashes.
Their body is static HTML; the `body: []` metadata field is intentionally empty
because the shared legacy renderer is not loaded on these pages. Home and
writing lists use the existing locale filter without shared script changes.

The user supplied the original new UI files on 2026-12-20: Downloads/site.css
and Downloads/site.txt (JavaScript). They are copied verbatim to `site/site.css`
and `site/site.js`, and replace the initial compatibility implementation.
Only the two new article routes load these files; existing pages retain their
original assets and design. `site/posts/rag-cag-kag/article.css` contains small
integration fixes for mobile navigation, the CAG non-run label and the column
width for this article without marginal notes. The article is not in a series.

Each article loads a locale-specific `search-index.js` before the supplied JS.
The indexes include only published entries of that locale. Regenerate them with
`python3 scripts/build_search_index.py` after changing content metadata.
The original `/rss.xml` stays Turkish; `/tr/rss.xml` mirrors it and `/en/rss.xml`
contains the published English articles. The rest of the new UI bundle
(prototype, head snippet and templates) was not provided, so no sitewide
template migration was attempted.

Run `npm run check` for metadata, source hashes, links and feed checks. To run
the browser suite, install the pinned Playwright development dependency and its
Chromium browser, start the local server above, then run `npm run test:browser`.
The browser suite covers both languages, both themes and widths 1440 and 375 px,
including clipboard copy, TOC, chart geometry, theme persistence and locale lists.
Screenshots are saved in ignored `test-results/`.
