"""Run with: python -m unittest discover tests"""
import sys
import tkinter as tk
import unicodedata
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from social_text_styler import App, COMBINING_UNDERLINE, stylize  # noqa: E402

LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"


class StylizeTests(unittest.TestCase):
    def test_every_combination_keeps_the_letters(self):
        for family in ("serif", "sans"):
            for bold in (False, True):
                for italic in (False, True):
                    with self.subTest(family=family, bold=bold, italic=italic):
                        out = stylize(LETTERS, family, bold, italic)
                        self.assertEqual(unicodedata.normalize("NFKC", out), LETTERS)
                        self.assertNotIn("Cn", {unicodedata.category(c) for c in out})

    def test_underline_skips_spaces(self):
        self.assertEqual(stylize("a b", underline=True), f"a{COMBINING_UNDERLINE} b{COMBINING_UNDERLINE}")

    def test_empty_text(self):
        self.assertEqual(stylize("", "sans", True, True, True), "")


class WindowTests(unittest.TestCase):
    def setUp(self):
        try:
            self.root = tk.Tk()
        except tk.TclError as error:
            self.skipTest(f"no display: {error}")
        self.root.withdraw()
        self.app = App(self.root)
        self.root.update()

    def tearDown(self):
        if hasattr(self, "root"):
            self.root.destroy()

    def output(self):
        return self.app.output.get("1.0", "end-1c")

    def type_text(self, text):
        self.app._clear_placeholder(None)
        self.app.input.insert("1.0", text)
        self.root.update()

    def test_hint_text_is_never_styled(self):
        self.assertEqual(self.output(), "")

    def test_typing_changing_style_and_clearing(self):
        self.type_text("Hi")
        self.assertEqual(self.output(), stylize("Hi", "sans", bold=True))
        self.app.italic.set(True)
        self.assertEqual(self.output(), stylize("Hi", "sans", True, True))
        self.app.clear_all()
        self.root.update()
        self.assertEqual(self.output(), "")

    def test_swap(self):
        self.app.swap_texts()
        self.assertEqual(self.output(), "")
        self.type_text("Hi")
        styled = self.output()
        self.app.swap_texts()
        self.assertEqual(self.app.input.get("1.0", "end-1c"), styled)


if __name__ == "__main__":
    unittest.main()
