"""The code searched with `git grep` at a ref, as the studio's search asks."""

from __future__ import annotations

import subprocess
import tempfile
from pathlib import Path

from django.test import SimpleTestCase

from apps.projects.services.codebase_file_service import CodebaseReadError
from apps.projects.services.codebase_search import MAX_PER_FILE, CodebaseSearch


def _git(root: Path, *args: str) -> None:
    subprocess.run(
        ['git', '-c', 'user.email=t@example.com', '-c', 'user.name=T', '-C', str(root), *args],
        check=True, capture_output=True,
    )


class CodebaseSearchTests(SimpleTestCase):
    def setUp(self) -> None:
        self._tmp = tempfile.TemporaryDirectory()
        self.root = Path(self._tmp.name)
        _git(self.root, 'init', '-q', '-b', 'main')
        self.write('src/app.py', 'def page_size():\n    return 20\n')
        self.write('node_modules/lib/index.js', 'page_size = 1\n')
        _git(self.root, 'add', '-A', '-f')
        _git(self.root, 'commit', '-qm', 'base')
        _git(self.root, 'checkout', '-qb', 'feature')
        self.write('src/limits.py', 'MAX_PAGE_SIZE = 100\n')
        _git(self.root, 'add', '-A')
        _git(self.root, 'commit', '-qm', 'feature')
        _git(self.root, 'checkout', '-q', 'main')
        self.search = CodebaseSearch(self.root)

    def tearDown(self) -> None:
        self._tmp.cleanup()

    def write(self, path: str, text: str) -> None:
        target = self.root / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(text)

    def paths(self, ref: str, query: str, **flags) -> list[str]:
        return [each.path for each in self.search.search(ref, query, **flags).files]

    def test_should_search_a_branch_that_is_not_checked_out(self) -> None:
        self.assertEqual(self.paths('feature', 'max_page'), ['src/limits.py'])
        self.assertEqual(self.paths('main', 'max_page'), [])

    def test_should_give_each_match_its_line(self) -> None:
        found = self.search.search('main', 'return')

        self.assertEqual([(m.line, m.text) for m in found.files[0].matches], [(2, '    return 20')])

    def test_should_ignore_case_unless_asked_not_to(self) -> None:
        self.assertEqual(self.paths('feature', 'max_page'), ['src/limits.py'])
        self.assertEqual(self.paths('feature', 'max_page', match_case=True), [])

    def test_should_take_a_regular_expression_when_asked(self) -> None:
        self.assertEqual(self.paths('feature', r'SIZE = \d+', regex=True), ['src/limits.py'])

    def test_should_say_when_a_regular_expression_is_broken(self) -> None:
        with self.assertRaises(CodebaseReadError) as caught:
            self.search.search('main', 'page(', regex=True)

        self.assertEqual(caught.exception.reason, 'bad_pattern')

    def test_should_leave_out_the_folders_the_explorer_hides(self) -> None:
        self.assertEqual(self.paths('main', 'page_size'), ['src/app.py'])

    def test_should_refuse_a_search_too_short_to_mean_anything(self) -> None:
        with self.assertRaises(CodebaseReadError) as caught:
            self.search.search('main', ' a ')

        self.assertEqual(caught.exception.reason, 'bad_query')

    def test_should_list_only_so_many_lines_from_one_file(self) -> None:
        self.write('many.txt', 'hit\n' * (MAX_PER_FILE + 5))
        _git(self.root, 'add', '-A')
        _git(self.root, 'commit', '-qm', 'many')

        found = self.search.search('main', 'hit')

        self.assertEqual(len(found.files[0].matches), MAX_PER_FILE)
        self.assertTrue(found.files[0].truncated)

    def test_should_know_which_refs_the_clone_has(self) -> None:
        self.assertTrue(self.search.has_ref('feature'))
        self.assertFalse(self.search.has_ref('refs/remotes/origin/nope'))
