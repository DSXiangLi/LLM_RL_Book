import unittest
from pathlib import Path

import lab_server


class WebEntryTests(unittest.TestCase):
    def test_code_api_exposes_the_six_pipeline_sources(self):
        payload = lab_server.api_code()
        files = payload["files"]
        self.assertEqual([item["id"] for item in files], ["generate", "verify", "filter", "train", "infer", "metrics"])
        self.assertEqual([item["step"] for item in files], ["采样", "验证", "过滤", "SFT", "推理", "评估"])
        for item in files:
            self.assertTrue(item["path"].startswith("src/"))
            self.assertTrue(item["file"].endswith(".py"))
            self.assertGreater(len(item["content"]), 100)
            self.assertTrue(item["note"])

    def test_shell_and_workbench_are_separate_pages(self):
        web = Path(lab_server.WEB_DIR)
        shell = (web / "index.html").read_text("utf-8")
        workbench = (web / "workbench.html").read_text("utf-8")
        self.assertIn("EXPERIMENT PIPELINE", shell)
        self.assertIn('id="codeTabs"', shell)
        self.assertIn('src="/workbench?embed=1"', shell)
        self.assertIn('id="stepper"', workbench)
        self.assertIn('/static/app.js', workbench)

    def test_workbench_and_code_routes_are_registered(self):
        routes = {getattr(route, "path", None) for route in lab_server.app.routes}
        self.assertIn("/", routes)
        self.assertIn("/workbench", routes)
        self.assertIn("/api/code", routes)


if __name__ == "__main__":
    unittest.main()
