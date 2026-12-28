import unittest
from pathlib import Path

import lab_server


class WebEntryTests(unittest.TestCase):
    def test_code_api_exposes_pipeline_and_colab_sources(self):
        payload = lab_server.api_code()
        files = payload["files"]
        self.assertEqual(
            [item["id"] for item in files],
            [
                "generate",
                "verify",
                "filter",
                "train",
                "infer",
                "metrics",
                "colab_mcp",
                "colab_job",
                "colab_orchestrator",
            ],
        )
        self.assertEqual(
            [item["step"] for item in files],
            ["采样", "验证", "过滤", "SFT", "推理", "评估", "Colab · MCP", "Colab · Job", "Colab · 编排"],
        )
        for item in files:
            self.assertTrue(item["path"].startswith(("src/", "scripts/")))
            self.assertTrue(item["file"].endswith(".py"))
            self.assertGreater(len(item["content"]), 100)
            self.assertTrue(item["note"])

    def test_shell_and_workbench_are_separate_pages(self):
        web = Path(lab_server.WEB_DIR)
        shell = (web / "index.html").read_text("utf-8")
        workbench = (web / "workbench.html").read_text("utf-8")
        self.assertIn("EXPERIMENT PIPELINE", shell)
        self.assertIn("Google Colab 远端执行", shell)
        self.assertIn('id="codeTabs"', shell)
        self.assertIn('src="/workbench?embed=1"', shell)
        self.assertIn('id="connectionBadge"', workbench)
        self.assertIn('id="notebookButton"', workbench)
        self.assertIn('id="runButton"', workbench)
        self.assertIn('id="stopButton"', workbench)
        self.assertIn('/static/app.js', workbench)

    def test_workbench_is_remote_and_has_no_local_runner_ui(self):
        web = Path(lab_server.WEB_DIR)
        shell = (web / "index.html").read_text("utf-8")
        workbench = (web / "workbench.html").read_text("utf-8")
        self.assertNotIn("先猜", shell)
        self.assertNotIn("先猜", workbench)
        self.assertNotIn("预测", workbench)
        self.assertNotIn("样本与过滤", workbench)
        self.assertNotIn("模型推理", workbench)
        self.assertNotIn("Cloud Studio", shell)
        self.assertNotIn("Cloud Studio", workbench)
        self.assertNotIn("演示模式", workbench)
        self.assertNotIn('id="stepper"', workbench)
        self.assertIn("Colab", workbench)
        self.assertIn("Notebook", workbench)
        self.assertIn("远端训练", workbench)
        self.assertIn("每轮结果", workbench)
        self.assertIn("configFields", workbench)

    def test_workbench_and_code_routes_are_registered(self):
        routes = {getattr(route, "path", None) for route in lab_server.app.routes}
        self.assertIn("/", routes)
        self.assertIn("/workbench", routes)
        self.assertIn("/api/code", routes)
        self.assertIn("/api/colab/state", routes)
        self.assertIn("/api/colab/connect", routes)
        self.assertIn("/api/colab/run", routes)
        self.assertIn("/api/colab/stop", routes)
        self.assertIn("/api/colab/artifact/{name}", routes)


if __name__ == "__main__":
    unittest.main()
