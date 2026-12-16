"""`CodebasePaths` — paths in a project's checkout as the code tools see them: kept inside the checkout, shown relative
to it, and with the noise directories left out."""

from __future__ import annotations

from pathlib import Path

__all__ = ['CodebasePaths']


class CodebasePaths:
    #: Directories no code tool lists, walks or searches.
    SKIP_DIRS = frozenset({
        '.git', '__pycache__', 'node_modules', 'dist', 'build', 'out',
        '.next', '.nuxt', '.turbo', '.cache', 'coverage', 'venv', '.venv',
        'env', '.tox', '.pytest_cache', '.mypy_cache', '.ruff_cache',
        'target', '.idea', '.vscode', '.gradle', '.parcel-cache',
        'vendor', 'static', 'staticfiles', 'media',
    })

    @staticmethod
    def within(root: Path, raw: str | None) -> Path | None:
        """The absolute path for `raw` if it stays inside `root`, else None; empty is the root itself."""
        candidate = (root / raw).resolve() if raw else root.resolve()
        try:
            candidate.relative_to(root.resolve())
        except ValueError:
            return None
        return candidate

    @staticmethod
    def label(root: Path, path: Path) -> str:
        """The path the agent is shown: relative to the checkout, never absolute."""
        try:
            return str(path.relative_to(root))
        except ValueError:
            return path.name
