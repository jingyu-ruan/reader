"""Build the local reader index from entries/ and memos/."""
import argparse
import subprocess
from datetime import datetime, timezone


def created_at(path):
    try:
        log = subprocess.run(
            ["git", "log", "--follow", "--diff-filter=A", "--format=%aI", "--", path.name],
            cwd=path.parent, text=True, capture_output=True, check=True,
        ).stdout.splitlines()
        if log:
            return log[-1]
    except (OSError, subprocess.CalledProcessError):
        pass
    start = getattr(path.stat(), "st_birthtime", None)
    if start is not None:
        return datetime.fromtimestamp(start, timezone.utc).isoformat()


import json
from datetime import date
from pathlib import Path

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("folder", type=Path, help="Directory containing entries/ or memos/")
root = parser.parse_args().folder.resolve()
items = []
dates = set()
for group in ("entries", "memos"):
    for path in sorted((root / group).rglob("*.md")):
        if not path.is_file() or root not in path.resolve().parents:
            continue
        rel = path.relative_to(root)
        if group == "entries":
            try:
                day = date.fromisoformat(path.stem).isoformat()
            except ValueError:
                parser.error(f"Expected YYYY-MM-DD.md at {rel}")
            if day != path.stem or day in dates:
                parser.error(f"Invalid or duplicate date at {rel}")
            dates.add(day)
        elif len(rel.parts) < 3:
            parser.error(f"Place {rel} under memos/<topic>/")
        items.append({"path": rel.as_posix(), "md": path.read_text(encoding="utf-8-sig")})
        if group == "memos":
            created = created_at(path)
            if created:
                items[-1]["createdAt"] = created
if not items:
    parser.error("No Markdown files found. Existing index was left untouched.")
dest = Path(__file__).resolve().parents[1] / "dist" / "articles.json"
tmp = dest.with_suffix(".json.tmp")
tmp.write_text(json.dumps(items, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
tmp.replace(dest)
print(f"Indexed {len(items)} documents in {dest}")
