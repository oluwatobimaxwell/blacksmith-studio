"""`VendoredPaths` — the folders whose files are other people's, never the project's own."""

from __future__ import annotations

__all__ = ['VendoredPaths']

#: Installed packages, build output and virtual environments, wherever in the repository they sit.
SKIPPED = ('node_modules/', 'vendor/', 'dist/', 'build/', '.venv/', '__pycache__/')


class VendoredPaths:
    @staticmethod
    def holds(path: str) -> bool:
        """Whether `path`, relative to the repository, is inside one of them."""
        return any(f'/{folder}' in f'/{path}' for folder in SKIPPED)
