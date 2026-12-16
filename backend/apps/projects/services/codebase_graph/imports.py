"""Reading the imports out of one file.

Two languages, because apprentice projects are scaffolded by our own
CLI and those are the two it writes: Python on the backend, TypeScript
and JavaScript on the front. A general parser for twelve languages is
capability we would pay for and not use.

Python goes through `ast`, which is in the standard library and is
exactly right: it sees the imports a regex would miss and none of the
ones inside a string. A file that will not parse is skipped rather
than guessed at, because a half-read import graph is worse than a file
missing from it.

TypeScript has no equivalent we can reach for without adding a Node
process to a Python worker, so it is matched. The pattern covers the
four forms that carry a path — `import … from '…'`, bare `import '…'`,
`export … from '…'`, and `require('…')` — and deliberately not dynamic
`import(expr)` where the argument is computed, because there is no
answer to read. That is a real gap and it is why the graph reports how
many imports it could not resolve.
"""

from __future__ import annotations

import ast
import re

#: `from x import y`, `import x`, and the relative forms. Extracted as
#: (level, module): level 0 is absolute, 1+ is the number of leading
#: dots, which the resolver needs to walk up from the importing file.
_TS_IMPORT = re.compile(
    r"""(?:^|[\s;}])                # not inside an identifier
        (?:import|export)\s+        # import … / export … from
        (?:[^'"()]*?\sfrom\s+)?     # optional clause before `from`
        ['"]([^'"]+)['"]            # the specifier
        |
        \brequire\s*\(\s*['"]([^'"]+)['"]\s*\)
    """,
    re.MULTILINE | re.VERBOSE,
)

#: Line comments and block comments, removed before matching so a
#: commented-out import does not become an edge. Strings elsewhere in
#: the file are left alone: the pattern requires the `import`/`require`
#: keyword immediately before, so a quoted path on its own is inert.
_TS_COMMENTS = re.compile(r'//[^\n]*|/\*.*?\*/', re.DOTALL)


class ImportReader:
    """Import specifiers from one file's source, unresolved.

    Returns what the file *said*, not what it meant. Turning `'./foo'`
    or `'apps.projects.models'` into a path in this repository is the
    resolver's job, and keeping the two apart is what lets either be
    tested without a checkout on disk.
    """

    PYTHON_SUFFIXES = frozenset({'.py'})
    MODULE_SUFFIXES = frozenset({'.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs'})

    @classmethod
    def handles(cls, suffix: str) -> bool:
        return suffix in cls.PYTHON_SUFFIXES or suffix in cls.MODULE_SUFFIXES

    @classmethod
    def language_for(cls, suffix: str) -> str:
        """Empty for a file this cannot parse. Every file is a node
        now, so this is asked about READMEs and lock files too, and
        answering "javascript" for a `.md` would be a label that is
        simply wrong rather than merely unhelpful."""
        if suffix in cls.PYTHON_SUFFIXES:
            return 'python'
        if suffix in {'.ts', '.tsx'}:
            return 'typescript'
        if suffix in cls.MODULE_SUFFIXES:
            return 'javascript'
        return ''

    @classmethod
    def read(cls, *, source: str, suffix: str) -> list[tuple[int, str]]:
        """`(level, specifier)` pairs. Level is the number of leading
        dots for a relative import and 0 for an absolute one, which is
        the one thing both languages need and spell differently."""
        if suffix in cls.PYTHON_SUFFIXES:
            return cls._python(source)
        return cls._module(source)

    @staticmethod
    def _python(source: str) -> list[tuple[int, str]]:
        try:
            tree = ast.parse(source)
        except (SyntaxError, ValueError):
            # Unparseable, so skipped. A guess here would put edges in
            # the graph that the interpreter would never make.
            return []

        found: list[tuple[int, str]] = []
        for node in ast.walk(tree):
            if isinstance(node, ast.Import):
                found.extend((0, alias.name) for alias in node.names)
            elif isinstance(node, ast.ImportFrom):
                # `from . import x` has no module. The dots are the
                # whole specifier, and the names are what is being
                # pulled out of the package they point at.
                module = node.module or ''
                level = node.level or 0
                if module:
                    found.append((level, module))
                else:
                    found.extend(
                        (level, alias.name) for alias in node.names
                    )
        return found

    @staticmethod
    def _module(source: str) -> list[tuple[int, str]]:
        stripped = _TS_COMMENTS.sub('', source)
        found: list[tuple[int, str]] = []
        for match in _TS_IMPORT.finditer(stripped):
            specifier = match.group(1) or match.group(2)
            if not specifier:
                continue
            # A JS relative import states its own depth, so the level
            # is folded into the specifier and the resolver reads it
            # there. Reported as 0 to keep one shape for both
            # languages.
            found.append((0, specifier))
        return found
