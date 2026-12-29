import json
import unittest
from pathlib import Path


LAB_DIR = Path(__file__).resolve().parents[1]
NOTEBOOK = LAB_DIR / "notebooks" / "T1-filtered-sft.ipynb"


class ColabNotebookTests(unittest.TestCase):
    def test_notebook_is_valid_and_points_to_github(self):
        notebook = json.loads(NOTEBOOK.read_text("utf-8"))
        self.assertEqual(notebook["nbformat"], 4)
        self.assertGreaterEqual(len(notebook["cells"]), 10)
        text = "\n".join(str(cell["source"]) for cell in notebook["cells"])
        self.assertIn("github.com/DSXiangLi/LLM_RL_Book", text)
        self.assertIn("Open In Colab", text)
        self.assertIn("T4", text)
        self.assertIn("colab_job.py", text)
        self.assertIn("sparse-checkout", text)
        self.assertIn("CONFIG_NAME", text)
        self.assertIn("OVERRIDES", text)

    def test_notebook_does_not_embed_compressed_source(self):
        notebook = json.loads(NOTEBOOK.read_text("utf-8"))
        text = "\n".join(str(cell["source"]) for cell in notebook["cells"])
        for forbidden in ("ARCHIVE_B64", "tarfile", "b64decode"):
            self.assertNotIn(forbidden, text)
        self.assertNotIn("extractall", text)

    def test_notebook_links_to_original_source_and_uses_isolated_runs(self):
        notebook = json.loads(NOTEBOOK.read_text("utf-8"))
        text = "\n".join(str(cell["source"]) for cell in notebook["cells"])
        self.assertIn(
            "labs/ch01-filtered-sft/src/generate.py",
            text,
        )
        self.assertIn("labs/ch01-filtered-sft/src/train.py", text)
        self.assertIn("latest_run.txt", text)
        self.assertIn("run-{time.strftime", text)
        self.assertIn("t1-results.zip", text)
        self.assertIn("GITHUB_TOKEN", text)
        self.assertIn("userdata.get", text)
        self.assertIn("subprocess.Popen", text)
        self.assertIn("job.log", text)
        self.assertIn("process.stdout", text)


if __name__ == "__main__":
    unittest.main()
