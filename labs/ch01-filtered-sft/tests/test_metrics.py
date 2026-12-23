import unittest

from src import demo
from src.metrics import compute_hard_frontier, pass_at_k, summarize_samples


class MetricsTests(unittest.TestCase):
    def test_pass_at_k(self):
        self.assertAlmostEqual(pass_at_k(8, 2, 4), 1 - 15 / 70, places=6)
        self.assertEqual(pass_at_k(8, 0, 8), 0.0)
        self.assertEqual(pass_at_k(8, 2, 8), 1.0)

    def test_demo_has_signal_and_hard_frontier(self):
        base = demo.build_samples("train", "base", 8)
        filtered = demo.build_samples("train", "filtered", 8)
        summary = summarize_samples(base, k=8)
        self.assertEqual(summary["prompts"], 8)
        self.assertEqual(summary["samples"], 64)
        self.assertGreater(summary["retention"], 0)
        self.assertLess(summary["retention"], 1)
        frontier = compute_hard_frontier(base, filtered, k=8)
        self.assertGreater(frontier["prompts"], 0)
        self.assertEqual(frontier[f"base_pass@8"], 0.0)

    def test_correct_counts_match_declared(self):
        for split, prompts in (("train", demo.DEMO_TRAIN_PROMPTS), ("test", demo.DEMO_TEST_PROMPTS)):
            rows = demo.build_samples(split, "base", 8)
            for prompt in prompts:
                n = sum(1 for row in rows if row["prompt_id"] == prompt["id"] and row["correct"])
                self.assertEqual(n, prompt["base_c"])

    def test_round2_fixture_has_more_signal(self):
        base = demo.build_samples("test", "base", 8)
        r1 = demo.build_samples("test", "r1", 8)
        r2 = demo.build_samples("test", "r2", 8)
        self.assertGreater(
            sum(1 for row in r2 if row["correct"]),
            sum(1 for row in r1 if row["correct"]),
        )
        self.assertGreater(
            sum(1 for row in r1 if row["correct"]),
            sum(1 for row in base if row["correct"]),
        )

    def test_cover_and_yield(self):
        rows = demo.build_samples("train", "base", 8)
        summary = summarize_samples(rows, k=8)
        self.assertAlmostEqual(summary["yield"], sum(1 for row in rows if row["correct"]) / len(rows))


if __name__ == "__main__":
    unittest.main()
