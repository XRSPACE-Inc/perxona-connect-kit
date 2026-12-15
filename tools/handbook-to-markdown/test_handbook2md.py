"""Runs handbook2md.py on small handbooks. Needs the packages in requirements.txt."""
import pathlib, subprocess, sys, tempfile, unittest

SCRIPT = pathlib.Path(__file__).with_name("handbook2md.py")
ALL = ("en", "zh-tw", "ja")


def handbook(sections, langs=ALL):
    nav = "".join(f'<a href="#{s}">{s}</a>' for s in sections)
    body = "".join(
        f'<section class="section" id="{s}">'
        + "".join(f'<div data-lang="{l}"><h2>{s} {l}</h2><p>{"text " * 20}</p></div>' for l in langs)
        + "</section>"
        for s in sections
    )
    return f"<nav>{nav}</nav>{body}"


class Handbook2md(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.src = pathlib.Path(tmp.name, "handbook.html")
        self.out = pathlib.Path(tmp.name, "out")
        self.out.mkdir()

    def convert(self, html):
        self.src.write_text(html, encoding="utf-8")
        return subprocess.run([sys.executable, SCRIPT, self.src, self.out], capture_output=True, text=True)

    def files(self):
        return {str(p.relative_to(self.out)): p.read_text(encoding="utf-8")
                for p in self.out.rglob("*") if p.is_file()}

    def test_writes_each_language_to_its_own_page(self):
        self.assertEqual(self.convert(handbook(["intro"])).returncode, 0)
        for lang in ALL:
            page = self.files()[f"docs/{lang}/intro.md"]
            self.assertIn(f"## intro {lang}", page)
            self.assertEqual(page.count("## "), 1)

    def test_deletes_the_page_of_a_removed_section_and_keeps_other_files(self):
        self.convert(handbook(["intro", "old"]))
        self.assertIn("docs/ja/old.md", self.files())
        (self.out / "docs" / "demo.mp4").write_text("kept")
        self.convert(handbook(["intro"]))
        self.assertFalse([f for f in self.files() if f.endswith("old.md")])
        self.assertIn("docs/demo.mp4", self.files())

    def test_changes_nothing_when_a_language_has_no_sections(self):
        self.convert(handbook(["intro"]))
        before = self.files()
        for html in ("<html>error page</html>", handbook(["intro"], langs=("en", "zh-tw"))):
            result = self.convert(html)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("No handbook sections found", result.stderr)
            self.assertEqual(self.files(), before)


if __name__ == "__main__":
    unittest.main()
