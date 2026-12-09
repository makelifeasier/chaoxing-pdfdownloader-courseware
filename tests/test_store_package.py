"""Standalone packaging tests: python -m unittest discover -s tests -p test_store_package.py"""
from io import BytesIO
from pathlib import Path
import importlib.util
import json
import shutil
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("edge_build", ROOT / "tools/build_edge_store.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)
SOURCE = ROOT / "extension"


class StoreBuildTests(unittest.TestCase):
    def test_package_is_deterministic_and_loadable(self):
        first = module.build(SOURCE)
        self.assertEqual(first, module.build(SOURCE))
        with zipfile.ZipFile(BytesIO(first)) as z:
            self.assertIsNone(z.testzip())
            self.assertEqual(set(z.namelist()), set(module.STORE_FILES))
            self.assertTrue(all(not n.startswith("extension/") for n in z.namelist()))
            self.assertIn("vendor/fflate-LICENSE.txt", z.namelist())

    def test_only_update_host_is_removed_and_no_update_program_or_controls_remain(self):
        manual = json.loads((SOURCE / "manifest.json").read_bytes())
        with zipfile.ZipFile(BytesIO(module.build(SOURCE))) as z:
            store = json.loads(z.read("manifest.json"))
            manual["host_permissions"].remove(module.GITHUB_HOST)
            self.assertEqual(store, manual)
            self.assertNotIn("updates.js", z.namelist())
            page = z.read("manager.html").decode()
            for token in ('id="check-update"', 'id="update-status"', 'id="update-link"', "updates.js"):
                self.assertNotIn(token, page)
            self.assertIn('v' + store["version"] + '</span>', page)
            self.assertIn('src="manager.js"', page)
            self.assertIn('Microsoft Edge 扩展商店管理', page)
            for n in set(z.namelist()) - {"manifest.json", "manager.html"}:
                original = (SOURCE/n).read_bytes()
                self.assertEqual(z.read(n), original if n.endswith(".png") else original.replace(b"\r\n", b"\n"), n)

    def test_unreviewed_extra_file_or_missing_marker_stops_build(self):
        with tempfile.TemporaryDirectory() as tmp:
            src = Path(tmp) / "extension"
            shutil.copytree(SOURCE, src)
            extra = src/"new-runtime.js"
            extra.write_text("{}",encoding="utf8")
            with self.assertRaises(ValueError): module.build(src)
            extra.unlink()
            page = src/"manager.html"
            page.write_text(page.read_text(encoding="utf8").replace(module.START, ""),encoding="utf8")
            with self.assertRaises(ValueError): module.build(src)
