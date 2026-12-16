"""Where `blacksmith init` puts each half, by the shape it wrote."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['ScaffoldLayout']


@dataclass(frozen=True)
class ScaffoldLayout:
    project_type: str

    @property
    def has_backend(self) -> bool:
        return self.project_type in ('fullstack', 'backend')

    @property
    def has_frontend(self) -> bool:
        return self.project_type in ('fullstack', 'frontend')

    @property
    def backend_dir(self) -> str:
        return 'backend' if self.project_type == 'fullstack' else '.'

    @property
    def frontend_dir(self) -> str:
        return 'frontend' if self.project_type == 'fullstack' else '.'

    @property
    def generates_client(self) -> bool:
        return self.project_type == 'fullstack'
