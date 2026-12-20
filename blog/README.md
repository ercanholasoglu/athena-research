# Let's Optimize Something

Recovered local source snapshot from `Desktop/atropos/site` on 2026-12-20.
The matching GitHub repository could not be identified. This snapshot has not
been deployed and is not connected to Cloudflare or any deployment workflow.

The site is plain static HTML. `site/data/content.json` contains entry metadata
and structured article bodies. `site/assets/site.js` renders locale-specific
home and writing lists and most existing article bodies. HTML routes live under
`site/{tr,en}/writing/<slug>/index.html`. There is no Markdown frontmatter or
build step. `site/rss.xml` is the existing Turkish feed; `site/sitemap.xml`
contains routes and translation pairs.

Run `bash scripts/check_blog.sh` to validate content metadata and translations.
For local preview, run `python3 -m http.server 8765 --directory site`.

This recovery snapshot preserves existing page content and design. Its initial
commit is a local baseline, not a claim that it matches a particular deployment
commit. Compare it against the intended publishing source before deploying.
