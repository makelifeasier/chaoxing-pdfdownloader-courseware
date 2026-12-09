"""Build a deterministic Edge Add-ons candidate without executing or modifying extension code."""
from io import BytesIO
from pathlib import Path
import json
import os
import re
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
GITHUB_HOST = "https://raw.githubusercontent.com/*"
MANUAL_SCRIPT = '<script type="module" src="updates.js"></script>'
START, END = "<!-- manual-update:start -->", "<!-- manual-update:end -->"
# Fail closed on unexpected files; review additions (including new runtime dependencies) before submitting.
STORE_FILES = set("""archive-worker.js background.js core.js icons/16.png icons/48.png icons/128.png
launcher.js manager.css manager.html manager.js manifest.json vendor/fflate-LICENSE.txt vendor/fflate.min.js""".split())


def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError("Expected one channel marker: " + old)
    return text.replace(old, new)


def build(source):
    paths = list(source.rglob("*"))
    if any(p.is_symlink() for p in paths):
        raise ValueError("Symlinks are not allowed in the extension package")
    files = {p.relative_to(source).as_posix() for p in paths if p.is_file()}
    if files != STORE_FILES | {"updates.js"}:
        raise ValueError("Review changed input inventory: " + str(sorted(files ^ (STORE_FILES | {"updates.js"}))))
    manifest = json.loads((source / "manifest.json").read_text(encoding="utf8"))
    version = manifest["version"]
    if not isinstance(version, str) or not re.fullmatch(r"(?:0|[1-9][0-9]{0,4})(?:\.(?:0|[1-9][0-9]{0,4})){0,3}", version):
        raise ValueError("Invalid extension version")
    if max(map(int, version.split("."))) not in range(1, 65536):
        raise ValueError("Invalid extension version")
    if manifest["host_permissions"].count(GITHUB_HOST) != 1 or "update_url" in manifest:
        raise ValueError("Review the update host and packaging configuration")
    manifest["host_permissions"].remove(GITHUB_HOST)
    page = (source / "manager.html").read_text(encoding="utf8")
    if page.count(START) != 1 or page.count(END) != 1 or page.index(START) >= page.index(END):
        raise ValueError("Review the manual-update control block")
    page = page[:page.index(START)] + '<span>更新由 Microsoft Edge 扩展商店管理</span>' + page[page.index(END)+len(END):]
    page = once(once(page, MANUAL_SCRIPT, ""), '<span id="extension-version"></span>',
                '<span id="extension-version">v' + version + '</span>')
    out = BytesIO()
    # Stored ZIP: identical bytes independent of installed zlib and file mtimes.
    with zipfile.ZipFile(out, "w", compression=zipfile.ZIP_STORED) as z:
        for name in sorted(STORE_FILES):
            if name == "manifest.json":
                data = (json.dumps(manifest, ensure_ascii=False, indent=2) + "\n").encode()
            elif name == "manager.html":
                data = page.encode()
            else:
                data = (source / name).read_bytes()
                if not name.endswith(".png"):
                    data = data.replace(b"\r\n", b"\n")
            if not name.endswith(".png") and (b"raw.githubusercontent.com" in data or b"updates.js" in data):
                raise ValueError("Manual update dependency in store package: " + name)
            entry = zipfile.ZipInfo(name, (1980, 1, 1, 0, 0, 0))
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, data)
    return out.getvalue()


if __name__ == "__main__":
    data = build(ROOT / "extension")
    output = ROOT / "dist" / "edge-store.zip"
    output.parent.mkdir(exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=output.parent, delete=False) as f:
        temp = Path(f.name)
    try:
        temp.write_bytes(data)
        os.replace(temp, output)
    finally:
        temp.unlink(missing_ok=True)
    print(output)
