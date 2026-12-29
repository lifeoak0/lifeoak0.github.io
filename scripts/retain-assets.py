"""Keep cached Pages documents usable during a release change."""
import json
from pathlib import Path, PurePosixPath
import shutil
import subprocess
import sys
import tarfile
import tempfile

DIST = Path("dist")
STATIC = "_next/static"
INDEX = "_next/current-assets.json"


def restore(archive):
    with tarfile.open(archive) as tar:
        members = {m.name.removeprefix("./"): m for m in tar if m.isfile()}
        # Pre-index releases contain only their own files. Never propagate
        # an earlier release's compatibility copies beyond the two-run window.
        names = json.load(tar.extractfile(members[INDEX])) if INDEX in members else members
        restored = 0
        for name in names:
            path = PurePosixPath(name)
            if (not path.is_relative_to(STATIC) or ".." in path.parts
                    or "\\" in name or ":" in name
                    or path.suffix not in {".css", ".js", ".woff2", ".woff", ".ttf"}):
                continue
            target = DIST / path
            if target.exists():
                continue
            target.parent.mkdir(parents=True, exist_ok=True)
            with tar.extractfile(members[name]) as src, target.open("xb") as dst:
                shutil.copyfileobj(src, dst)
            restored += 1
        print(f"{archive}: restored {restored} static assets")


def previous_releases():
    runs = subprocess.check_output([
        "gh", "run", "list", "--workflow", "pages.yml", "--branch", "main",
        "--status", "success", "--limit", "2", "--json", "databaseId",
    ], text=True)
    for run in json.loads(runs):
        run_id = str(run["databaseId"])
        with tempfile.TemporaryDirectory() as tmp:
            # Pages artifacts expire. An expired archive must not block a new release.
            download = subprocess.run([
                "gh", "run", "download", run_id, "--name", "github-pages", "--dir", tmp
            ])
            if download.returncode:
                print(f"::warning::Pages artifact unavailable for {run_id}")
                continue
            restore(Path(tmp) / "artifact.tar")


if __name__ == "__main__":
    current = sorted(p.relative_to(DIST).as_posix() for p in (DIST / STATIC).rglob("*") if p.is_file())
    if not current:
        raise SystemExit("Run pnpm build before restoring assets")
    (DIST / INDEX).write_text(json.dumps(current), encoding="utf-8")
    if sys.argv[1:]:
        for archive in sys.argv[1:]:
            restore(archive)
    else:
        previous_releases()
