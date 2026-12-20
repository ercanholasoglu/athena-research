# Let's Optimize Something

Recovered local source snapshot from `Desktop/atropos/site` on 2026-12-20.
The original publishing repository could not be identified. At the user's
suggestion this snapshot is staged under `athena-research/blog/` for draft PR
review; `athena-research/main` did not previously contain a blog. This snapshot
has not been deployed and is not connected to Cloudflare or a deployment workflow.

The site is plain static HTML. `site/data/content.json` contains entry metadata
and structured article bodies. `site/assets/site.js` renders locale-specific
home and writing lists and most existing article bodies. HTML routes live under
`site/{tr,en}/writing/<slug>/index.html`. There is no Markdown frontmatter or
build step. `site/rss.xml` is the existing Turkish feed; `site/sitemap.xml`
contains routes and translation pairs.

Run `bash scripts/check_blog.sh` to validate content metadata and translations.
For local preview, run `python3 -m http.server 8765 --directory site`.

This recovery snapshot preserves existing page content and design. The first
PR commit adds the recovered baseline under `blog/`; the second adds the article
and its UI. Compare the snapshot against the intended publishing source before
deploying; it is not claimed to match a particular deployment commit.

The RAG/CAG/KAG pages keep their supplied HTML bodies and chart CSS verbatim.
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
