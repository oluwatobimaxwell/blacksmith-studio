"""Building an import graph from a checkout.

Against a real directory rather than mocks, because every interesting
case here is about what is on disk: whether `from .models import X`
finds `models.py`, whether `@/shared/x` finds the file the tsconfig
says it does, and whether a node_modules the size of a small country
is walked. A mocked filesystem would answer only that the code calls
the functions it calls.
"""

from __future__ import annotations

import tempfile
from pathlib import Path
from unittest import mock

from django.test import SimpleTestCase

from apps.projects.services.codebase_graph import store
from apps.projects.services.codebase_graph.revision import CheckoutRevision
from apps.projects.services.codebase_graph import CodebaseGraphService
from apps.projects.services.codebase_graph import (
    CodebaseGraphExtractor,
    CodebaseGraphStore,
    ImportReader,
)


class _Checkout:
    """A throwaway repository on disk."""

    def __init__(self, root: Path) -> None:
        self.root = root

    def write(self, rel: str, source: str = '') -> Path:
        path = self.root / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(source, encoding='utf-8')
        return path


class CodebaseGraphExtractorTests(SimpleTestCase):
    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.repo = _Checkout(Path(self._dir.name))
        self.extractor = CodebaseGraphExtractor()

    def _build(self):
        return self.extractor.build(root=self.repo.root)

    def _edges(self, graph) -> set[tuple[str, str]]:
        return {(edge.source, edge.target) for edge in graph.edges}

    def _node(self, graph, path: str):
        return next(node for node in graph.nodes if node.path == path)

    # -- python ---------------------------------------------------------

    def test_should_link_a_relative_python_import_to_its_module(self) -> None:
        self.repo.write('app/__init__.py')
        self.repo.write('app/models.py', 'X = 1\n')
        self.repo.write('app/views.py', 'from .models import X\n')

        self.assertIn(
            ('app/views.py', 'app/models.py'), self._edges(self._build()),
        )

    def test_should_link_an_absolute_python_import(self) -> None:
        self.repo.write('apps/__init__.py')
        self.repo.write('apps/billing/__init__.py')
        self.repo.write('apps/billing/wallet.py', 'BALANCE = 0\n')
        self.repo.write(
            'apps/main.py', 'from apps.billing.wallet import BALANCE\n',
        )

        self.assertIn(
            ('apps/main.py', 'apps/billing/wallet.py'),
            self._edges(self._build()),
        )

    def test_should_resolve_a_symbol_import_to_the_package(self) -> None:
        """`from a.models import Thing` names a symbol, not a module."""
        self.repo.write('a/__init__.py')
        self.repo.write('a/models/__init__.py', 'Thing = 1\n')
        self.repo.write('a/views.py', 'from a.models import Thing\n')

        self.assertIn(
            ('a/views.py', 'a/models/__init__.py'),
            self._edges(self._build()),
        )

    def test_should_skip_a_python_file_that_does_not_parse(self) -> None:
        """A guess would put an edge in that the interpreter never makes."""
        self.repo.write('a/__init__.py')
        self.repo.write('a/models.py')
        self.repo.write('a/broken.py', 'from .models import (\n')

        graph = self._build()

        self.assertEqual(
            [e for e in graph.edges if e.source == 'a/broken.py'], [],
        )

    def test_should_not_follow_an_import_out_of_the_repository(self) -> None:
        self.repo.write('a/__init__.py')
        self.repo.write('a/views.py', 'import django\nfrom os import path\n')

        graph = self._build()

        self.assertEqual(graph.edges, [])
        self.assertEqual(graph.unresolved, 2)

    # -- typescript -----------------------------------------------------

    def test_should_link_a_relative_module_import(self) -> None:
        self.repo.write('src/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "import { a } from './util'\n")

        self.assertIn(
            ('src/app.ts', 'src/util.ts'), self._edges(self._build()),
        )

    def test_should_link_a_folder_import_to_its_index(self) -> None:
        self.repo.write('src/thing/index.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "import { a } from './thing'\n")

        self.assertIn(
            ('src/app.ts', 'src/thing/index.ts'), self._edges(self._build()),
        )

    def test_should_follow_a_tsconfig_path_alias(self) -> None:
        """`@/x` is most of the imports in an app, so dropping them
        would leave the graph describing a different repository."""
        self.repo.write(
            'tsconfig.json',
            '{"compilerOptions": {"paths": {"@/*": ["src/*"]}}}',
        )
        self.repo.write('src/shared/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.tsx', "import { a } from '@/shared/util'\n")

        self.assertIn(
            ('src/app.tsx', 'src/shared/util.ts'), self._edges(self._build()),
        )

    def test_should_read_a_tsconfig_with_comments_and_trailing_commas(
        self,
    ) -> None:
        """Which `tsconfig.json` is allowed and `json.loads` is not."""
        self.repo.write(
            'tsconfig.json',
            '{\n  // paths\n  "compilerOptions": {"paths": {"@/*": ["src/*"]},},\n}',
        )
        self.repo.write('src/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "import { a } from '@/util'\n")

        self.assertIn(
            ('src/app.ts', 'src/util.ts'), self._edges(self._build()),
        )

    def test_should_ignore_an_import_that_is_commented_out(self) -> None:
        self.repo.write('src/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "// import { a } from './util'\n")

        self.assertEqual(self._build().edges, [])

    def test_should_link_a_require_call(self) -> None:
        self.repo.write('src/util.js', 'module.exports = 1\n')
        self.repo.write('src/app.js', "const a = require('./util')\n")

        self.assertIn(
            ('src/app.js', 'src/util.js'), self._edges(self._build()),
        )

    # -- shape ----------------------------------------------------------

    def test_should_count_how_many_files_import_a_file(self) -> None:
        """The number the page leads on: the spine of the project."""
        self.repo.write('src/util.ts', 'export const a = 1\n')
        for name in ('one', 'two', 'three'):
            self.repo.write(f'src/{name}.ts', "import './util'\n")

        self.assertEqual(self._node(self._build(), 'src/util.ts').imported_by, 3)

    def test_should_group_a_node_by_its_top_level_folder(self) -> None:
        self.repo.write('backend/app.py')
        self.repo.write('readme.ts')

        graph = self._build()

        self.assertEqual(self._node(graph, 'backend/app.py').group, 'backend')
        self.assertEqual(self._node(graph, 'readme.ts').group, '')

    def test_should_include_a_file_it_cannot_parse(self) -> None:
        """A folder on the map is a folder. One showing three of its
        nine files because the rest were markdown would be lying about
        what is in there, and the README is often what to open first."""
        self.repo.write('src/app.ts', 'export const a = 1\n')
        self.repo.write('README.md', '# hello\n')
        self.repo.write('package.json', '{}\n')

        paths = [node.path for node in self._build().nodes]

        self.assertIn('README.md', paths)
        self.assertIn('package.json', paths)

    def test_should_include_a_dotfile(self) -> None:
        """`.env.example` says which variables to set and `.gitignore`
        says what is deliberately absent. The file tree shows both, so
        the map has to as well."""
        self.repo.write('.gitignore', 'dist\n')
        self.repo.write('.github/workflows/ci.yml', 'on: push\n')

        paths = [node.path for node in self._build().nodes]

        self.assertIn('.gitignore', paths)
        self.assertIn('.github/workflows/ci.yml', paths)

    def test_should_leave_the_language_blank_when_there_is_not_one(self) -> None:
        self.repo.write('README.md', '# hello\n')

        self.assertEqual(self._node(self._build(), 'README.md').language, '')

    def test_should_give_an_unparseable_file_no_imports(self) -> None:
        """It is a node because it is in the folder, not because it
        has anything to say about what depends on what."""
        self.repo.write('README.md', "import './app'\n")
        self.repo.write('app.ts', 'export const a = 1\n')

        self.assertEqual(self._build().edges, [])

    def test_should_still_refuse_the_directories_the_reader_hides(self) -> None:
        """`.git/config` holds a live installation token, so this is
        not a matter of taste. Shown on the map, it would be a path
        somebody could then ask the reader for."""
        self.repo.write('src/app.ts', 'export const a = 1\n')
        self.repo.write('.git/config', '[remote]\n')
        self.repo.write('node_modules/pkg/index.js', 'module.exports = 1\n')

        paths = [node.path for node in self._build().nodes]

        self.assertEqual(paths, ['src/app.ts'])

    def test_should_not_walk_into_node_modules_or_git(self) -> None:
        self.repo.write('src/app.ts', "import 'x'\n")
        self.repo.write('node_modules/pkg/index.js', 'module.exports = 1\n')
        self.repo.write('.git/hooks/thing.py', 'x = 1\n')

        self.assertEqual(
            [node.path for node in self._build().nodes], ['src/app.ts'],
        )

    def test_should_link_an_import_of_a_file_that_is_not_code(self) -> None:
        """A stylesheet is a real dependency and now has a node to
        point at."""
        self.repo.write('src/styles.css', 'body { color: red }\n')
        self.repo.write('src/app.ts', "import './styles.css'\n")

        self.assertIn(
            ('src/app.ts', 'src/styles.css'), self._edges(self._build()),
        )

    def test_should_not_link_a_file_to_itself(self) -> None:
        """A barrel re-exporting itself is a resolver artifact, not an
        edge somebody can learn anything from."""
        self.repo.write('src/index.ts', "export * from './index'\n")

        self.assertEqual(self._build().edges, [])

    def test_should_produce_the_same_graph_from_the_same_checkout(self) -> None:
        self.repo.write('src/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "import './util'\n")

        first, second = self._build(), self._build()

        self.assertEqual(
            [n.path for n in first.nodes], [n.path for n in second.nodes],
        )
        self.assertEqual(self._edges(first), self._edges(second))


class ImportReaderTests(SimpleTestCase):
    def test_should_read_the_dot_count_of_a_relative_python_import(self) -> None:
        found = ImportReader.read(
            source='from ..sibling import thing\n', suffix='.py',
        )

        self.assertEqual(found, [(2, 'sibling')])

    def test_should_read_a_bare_side_effect_import(self) -> None:
        found = ImportReader.read(source="import './styles.css'\n", suffix='.ts')

        self.assertEqual(found, [(0, './styles.css')])

    def test_should_treat_a_tsx_file_as_typescript(self) -> None:
        self.assertEqual(ImportReader.language_for('.tsx'), 'typescript')


class CodebaseGraphStoreTests(SimpleTestCase):
    """The handoff between the worker that writes and the web container
    that reads."""

    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.repo = _Checkout(Path(self._dir.name) / 'checkout')
        workspace = Path(self._dir.name) / 'workspace'
        patched = mock.patch.object(store, '_WORKSPACE_ROOT', workspace)
        patched.start()
        self.addCleanup(patched.stop)

    def _built(self):
        self.repo.write('src/util.ts', 'export const a = 1\n')
        self.repo.write('src/app.ts', "import './util'\n")
        return CodebaseGraphExtractor().build(root=self.repo.root)

    def test_should_survive_a_round_trip_through_disk(self) -> None:
        built = self._built()

        CodebaseGraphStore.write('proj-1', built)
        read = CodebaseGraphStore.read('proj-1')

        self.assertEqual(
            [n.path for n in read.nodes], [n.path for n in built.nodes],
        )
        self.assertEqual(
            {(e.source, e.target) for e in read.edges},
            {(e.source, e.target) for e in built.edges},
        )

    def test_should_read_a_missing_graph_as_absent(self) -> None:
        self.assertIsNone(CodebaseGraphStore.read('never-built'))

    def test_should_read_a_corrupt_graph_as_absent(self) -> None:
        """Unreadable JSON is answered by building it again, which is
        what the caller does when it gets nothing."""
        path = CodebaseGraphStore.path_for('proj-1')
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text('{ this is not json', encoding='utf-8')

        self.assertIsNone(CodebaseGraphStore.read('proj-1'))

    def test_should_leave_no_temporary_file_behind(self) -> None:
        """The write is a rename, so a reader sees the old graph or the
        new one and never a partial. The scratch file must not outlive
        it."""
        CodebaseGraphStore.write('proj-1', self._built())

        leftovers = list(
            CodebaseGraphStore.path_for('proj-1').parent.glob('*.tmp'),
        )
        self.assertEqual(leftovers, [])

    def test_should_write_outside_the_checkout(self) -> None:
        """A generated file inside the repository would land in the
        apprentice's own `git status`."""
        CodebaseGraphStore.write('proj-1', self._built())

        written = CodebaseGraphStore.path_for('proj-1')
        self.assertFalse(
            str(written).startswith(str(self.repo.root)),
        )


class CheckoutRevisionTests(SimpleTestCase):
    """Reading the commit off `.git` without running git.

    The web container mounts the workspace read-only and answers this
    on the read path, so it has to be files and nothing else.
    """

    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.root = Path(self._dir.name)
        (self.root / '.git').mkdir()

    def _write(self, rel: str, body: str) -> None:
        path = self.root / '.git' / rel
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(body, encoding='utf-8')

    def test_should_read_a_branch_head(self) -> None:
        self._write('HEAD', 'ref: refs/heads/main\n')
        self._write('refs/heads/main', 'a' * 40 + '\n')

        self.assertEqual(CheckoutRevision.read(self.root), 'a' * 40)

    def test_should_read_a_detached_head(self) -> None:
        self._write('HEAD', 'b' * 40 + '\n')

        self.assertEqual(CheckoutRevision.read(self.root), 'b' * 40)

    def test_should_fall_back_to_packed_refs(self) -> None:
        """`git gc` deletes the loose ref, so a packed checkout has no
        `refs/heads/main` file to read."""
        self._write('HEAD', 'ref: refs/heads/main\n')
        self._write(
            'packed-refs',
            '# pack-refs with: peeled fully-peeled sorted\n'
            + 'c' * 40 + ' refs/heads/main\n'
            + 'd' * 40 + ' refs/remotes/origin/main\n',
        )

        self.assertEqual(CheckoutRevision.read(self.root), 'c' * 40)

    def test_should_answer_empty_for_a_checkout_with_no_git(self) -> None:
        self.assertEqual(CheckoutRevision.read(Path(self._dir.name) / 'nope'), '')

    def test_should_refuse_a_head_that_is_not_a_sha(self) -> None:
        self._write('HEAD', 'not a sha at all\n')

        self.assertEqual(CheckoutRevision.read(self.root), '')


class GraphStalenessTests(SimpleTestCase):
    """A graph is only as true as the commit it was walked from."""

    def setUp(self) -> None:
        self._dir = tempfile.TemporaryDirectory()
        self.addCleanup(self._dir.cleanup)
        self.repo = _Checkout(Path(self._dir.name) / 'checkout')
        self.repo.write('src/app.ts', "import './util'\n")
        self.repo.write('src/util.ts', 'export const a = 1\n')

    def _at(self, sha: str):
        head = self.repo.root / '.git'
        head.mkdir(parents=True, exist_ok=True)
        (head / 'HEAD').write_text(sha + '\n', encoding='utf-8')
        return CodebaseGraphExtractor().build(root=self.repo.root)

    def test_should_record_the_commit_it_walked(self) -> None:
        graph = self._at('e' * 40)

        self.assertEqual(graph.revision, 'e' * 40)

    def test_should_call_a_graph_stale_once_the_checkout_moves(self) -> None:
        graph = self._at('e' * 40)
        (self.repo.root / '.git' / 'HEAD').write_text('f' * 40, encoding='utf-8')

        self.assertTrue(
            CodebaseGraphService._overtaken(graph, self.repo.root),
        )

    def test_should_not_call_a_graph_stale_at_the_same_commit(self) -> None:
        graph = self._at('e' * 40)

        self.assertFalse(
            CodebaseGraphService._overtaken(graph, self.repo.root),
        )

    def test_should_treat_an_unknown_commit_as_current(self) -> None:
        """Rebuilding on every request because no sha was found is a
        worse failure than showing one that is slightly behind."""
        graph = CodebaseGraphExtractor().build(root=self.repo.root)

        self.assertEqual(graph.revision, '')
        self.assertFalse(
            CodebaseGraphService._overtaken(graph, self.repo.root),
        )
