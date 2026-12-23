import unittest

from src.common import extract_answer, is_correct, normalize_answer


class VerifyTests(unittest.TestCase):
    def test_extract_hash_priority(self):
        text = "some work 48+24=72\n#### 72\nmore text 99"
        self.assertEqual(extract_answer(text), "72")

    def test_extract_boxed(self):
        self.assertEqual(extract_answer("blah \\boxed{42} blah"), "42")
        self.assertEqual(extract_answer("\\boxed{\\frac{1}{2}}"), "\\frac{1}{2}")

    def test_extract_last_number(self):
        self.assertEqual(extract_answer("The answer is 72."), "72")
        self.assertIsNone(extract_answer("I do not know."))

    def test_correct_numeric_and_fraction(self):
        self.assertTrue(is_correct("72", "72"))
        self.assertTrue(is_correct("0.5", "1/2"))
        self.assertTrue(is_correct("1,000", "1000"))
        self.assertFalse(is_correct("71", "72"))
        self.assertFalse(is_correct(None, "72"))

    def test_normalize(self):
        self.assertEqual(normalize_answer(" $72.0$ "), "72.0")
        self.assertEqual(normalize_answer("\\text{72}"), "72")


if __name__ == "__main__":
    unittest.main()
