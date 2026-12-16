"""Turning a specifier into a file in this repository, or into nothing.

Nothing is the common answer and the correct one. `django`, `react`
and `numpy` all resolve to nothing here, and that is the point: the
graph is the apprentice's own code, and an edge to a package they did
not write tells them nothing they can act on.

The resolution rules are the module systems' own, kept deliberately
shallow:

Python walks the dotted path from the repository root and accepts
either `a/b/c.py` or `a/b/c/__init__.py`, then falls back to the
package one level up, because `from apps.projects.models import
Project` names a symbol in a package, not a module called `Project`.
Relative imports count their dots up from the importing file's folder.

JavaScript resolves `./x` and `../x` against the importing file, and
bare specifiers against the `paths` in the nearest `tsconfig.json`
when there is one. Extensions and `/index` are tried in the order the
bundlers try them.

This is approximate and says so. `tsconfig` inheritance, package
`exports` maps, and computed dynamic imports are all out of reach
without running the toolchain, so the graph counts what it could not
resolve and shows the number rather than implying it found everything.
"""

from __future__ import annotations

import json
import re
from pathlib import Path

#: The order a bundler tries them, so the first hit is the one the
#: build would pick.
_MODULE_CANDIDATES = (
    '.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs',
    '/index.ts', '/index.tsx', '/index.js', '/index.jsx',
)

#: Trailing commas and comments, which `tsconfig.json` is allowed and
#: `json.loads` is not.
_JSONC_COMMENTS = re.compile(r'//[^\n]*|/\*.*?\*/', re.DOTALL)
_TRAILING_COMMA = re.compile(r',(\s*[}\]])')


class ImportResolver:
    """Specifier plus importing file, to a repository-relative path.

    Holds the `tsconfig` aliases it discovers, because a repository
    with a frontend has one and resolving `@/shared/x` without it would
    drop most of the edges in the app.
    """

    def __init__(self, root: Path) -> None:
        self._root = root
        self._aliases = self._read_aliases(root)

    # -- entry point ----------------------------------------------------

    def resolve(
        self, *, specifier: str, level: int, importer: Path, language: str,
    ) -> Path | None:
        if language == 'python':
            return self._python(specifier, level, importer)
        return self._module(specifier, importer)

    # -- python ---------------------------------------------------------

    def _python(self, module: str, level: int, importer: Path) -> Path | None:
        if level:
            # `from ..x import y` starts at the importing file's folder
            # and walks up one less than the dot count, because the
            # first dot is the folder itself.
            base = importer.parent
            for _ in range(level - 1):
                base = base.parent
            if not self._inside(base):
                return None
            parts = module.split('.') if module else []
            return self._python_file(base.joinpath(*parts))

        parts = module.split('.')
        # The whole path first, then one level up: `from a.b.models
        # import Thing` names a symbol, and `Thing` is not a module.
        for depth in (len(parts), len(parts) - 1):
            if depth <= 0:
                break
            hit = self._python_file(self._root.joinpath(*parts[:depth]))
            if hit is not None:
                return hit
        return None

    def _python_file(self, base: Path) -> Path | None:
        for candidate in (base.with_suffix('.py'), base / '__init__.py'):
            if self._inside(candidate) and candidate.is_file():
                return candidate
        return None

    # -- javascript / typescript ----------------------------------------

    def _module(self, specifier: str, importer: Path) -> Path | None:
        if specifier.startswith('.'):
            return self._module_file(importer.parent / specifier)

        aliased = self._apply_alias(specifier)
        if aliased is None:
            return None
        return self._module_file(aliased)

    def _module_file(self, base: Path) -> Path | None:
        # An explicit extension that exists wins outright — `./x.css`
        # and `./x.json` are real imports and belong in the graph.
        if base.suffix and self._inside(base) and base.is_file():
            return base
        for suffix in _MODULE_CANDIDATES:
            candidate = Path(str(base) + suffix)
            if self._inside(candidate) and candidate.is_file():
                return candidate
        return None

    def _apply_alias(self, specifier: str) -> Path | None:
        for prefix, targets in self._aliases.items():
            if not specifier.startswith(prefix):
                continue
            rest = specifier[len(prefix):]
            for target in targets:
                return self._root / target / rest if rest else self._root / target
        return None

    # -- tsconfig -------------------------------------------------------

    @classmethod
    def _read_aliases(cls, root: Path) -> dict[str, list[str]]:
        """`{'@/': ['src/']}` and friends, from the first `tsconfig.json`
        that declares `paths`.

        Shallow on purpose: `extends` is not followed and only the
        nearest few configs are read. Getting this exactly right means
        running the TypeScript resolver, and the cost of being
        approximate here is a few unresolved edges, which the graph
        already reports.
        """
        aliases: dict[str, list[str]] = {}
        candidates = [root / 'tsconfig.json', *sorted(
            path for path in root.glob('*/tsconfig.json')
        )[:8]]
        for config in candidates:
            if not config.is_file():
                continue
            paths = cls._paths_from(config)
            base = config.parent.relative_to(root)
            for pattern, targets in paths.items():
                prefix = pattern.rstrip('*')
                resolved = [
                    str(base / target.rstrip('*')).lstrip('./')
                    for target in targets
                ]
                aliases.setdefault(prefix, resolved)
        return aliases

    @staticmethod
    def _paths_from(config: Path) -> dict[str, list[str]]:
        try:
            raw = config.read_text(encoding='utf-8', errors='replace')
        except OSError:
            return {}
        cleaned = _TRAILING_COMMA.sub(
            r'\1', _JSONC_COMMENTS.sub('', raw),
        )
        try:
            parsed = json.loads(cleaned)
        except ValueError:
            return {}
        options = parsed.get('compilerOptions') or {}
        paths = options.get('paths') or {}
        base_url = (options.get('baseUrl') or '.').strip('./')
        return {
            pattern: [
                f'{base_url}/{target}'.lstrip('/') if base_url else target
                for target in targets
            ]
            for pattern, targets in paths.items()
            if isinstance(targets, list)
        }

    # -- guard ----------------------------------------------------------

    def _inside(self, candidate: Path) -> bool:
        """Never leave the checkout. A `../../../etc/passwd` in a source
        file is not a threat the way a request parameter is, but the
        graph must not claim an edge to a file outside the repository
        either way."""
        try:
            candidate.resolve().relative_to(self._root.resolve())
        except (ValueError, OSError):
            return False
        return True
