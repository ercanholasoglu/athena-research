#!/usr/bin/env bash
set -euo pipefail

ROOT="$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)"
SITE="$ROOT/site"
CONTENT="$SITE/data/content.json"

python3 - "$ROOT" <<'PY'
import json
import pathlib
import sys

root = pathlib.Path(sys.argv[1])
site = root / "site"
data = json.loads((site / "data/content.json").read_text())
entries = data.get("entries", [])
assert isinstance(entries, list), "entries must be a list"

by_key = {(e.get("locale"), e.get("slug")): e for e in entries}
errors = []

for entry in entries:
    required = ("id", "type", "locale", "slug", "title", "description", "status")
    for field in required:
        if not entry.get(field):
            errors.append(f"missing {field}: {entry.get('id')} / {entry.get('locale')}")

    if entry.get("status") == "published" and entry.get("type") in {"article", "note", "project"}:
        route = site / entry["locale"] / (
            "writing" if entry["type"] == "article" else entry["type"]
        ) / entry["slug"] / "index.html"
        if not route.is_file():
            errors.append(f"published entry has no route: {route}")

    translation = entry.get("translation")
    if translation:
        target = by_key.get((translation.get("locale"), translation.get("slug")))
        if not target:
            errors.append(f"missing translation target: {entry.get('id')} -> {translation}")
        elif target.get("translation", {}).get("locale") != entry.get("locale") or target.get("translation", {}).get("slug") != entry.get("slug"):
            errors.append(f"non-reciprocal translation: {entry.get('id')} / {entry.get('locale')}")

    for block in entry.get("body", []):
        if block.get("type") == "math" and not block.get("latex"):
            errors.append(f"math block has no LaTeX: {entry.get('id')} / {entry.get('locale')}")

if errors:
    print("BLOG CHECK FAILED")
    print("\n".join(f"- {error}" for error in errors))
    raise SystemExit(1)

published = [e for e in entries if e.get("status") == "published"]
print(f"BLOG CHECK OK: {len(entries)} entries, {len(published)} published")
PY
