from __future__ import annotations

from typing import ClassVar

__all__ = ['ProjectPeople']


class ProjectPeople:
    """What a product knows of the people on a project that Studio does not. Alone, Studio has nothing to add. A product
    registers its own when it starts."""

    _product: ClassVar[ProjectPeople | None] = None

    @classmethod
    def register(cls, people: ProjectPeople) -> None:
        ProjectPeople._product = people

    @classmethod
    def current(cls) -> ProjectPeople:
        return ProjectPeople._product or ProjectPeople()

    def role_of(self, user, project):
        """The `WorkspaceRole` someone has on this project, ahead of any other they hold in its workspace, or None."""
        return None

    def fixed_archetype(self, project) -> str:
        """The archetype everyone who joins takes, whatever they answer. Empty where it is theirs to answer."""
        return ''

    def managers_of(self, project) -> list:
        """Who runs a managed project besides its holder. With anyone named, the holder runs it only if named too."""
        return []
