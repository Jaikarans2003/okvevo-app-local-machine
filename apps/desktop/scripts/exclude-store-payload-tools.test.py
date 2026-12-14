from pathlib import Path
import importlib.util
import json
import tempfile
import unittest

_spec = importlib.util.spec_from_file_location(
    "exclude_store_payload_tools",
    Path(__file__).with_name("exclude-store-payload-tools.py"),
)
_mod = importlib.util.module_from_spec(_spec)
assert _spec.loader is not None
_spec.loader.exec_module(_mod)
exclude_store_payload_tools = _mod.exclude_store_payload_tools


class ExcludeStorePayloadTools(unittest.TestCase):
    def test_drops_tree_and_facts_entry(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            tool = root / "tools" / "cua-driver-1.0"
            tool.mkdir(parents=True)
            (tool / "bin").write_text("x", encoding="utf-8")
            facts = root / "tools" / "facts.json"
            facts.write_text(json.dumps({
                "schema": 1,
                "packages": {
                    "cua-driver": {"entry": "cua-driver-1.0", "version": "1", "target": "win32-x64", "artifacts": ["a" * 64]},
                    "git": {"entry": "git", "version": "1", "target": "win32-x64", "artifacts": ["b" * 64]},
                },
            }), encoding="utf-8")
            (root / "manifest.json").write_text(json.dumps({
                "launchers": [{"name": "hermes"}, {"name": "cua-driver"}],
            }), encoding="utf-8")
            removed = exclude_store_payload_tools(root)
            self.assertTrue(any("cua-driver" in item for item in removed))
            self.assertFalse(tool.exists())
            packages = json.loads(facts.read_text(encoding="utf-8"))["packages"]
            self.assertNotIn("cua-driver", packages)
            self.assertIn("git", packages)
            launchers = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["launchers"]
            self.assertEqual(launchers, [{"name": "hermes"}])


if __name__ == "__main__":
    unittest.main()
