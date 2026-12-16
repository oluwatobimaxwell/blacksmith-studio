"""`Permissions` — the permissions studio tools are declared with."""

from __future__ import annotations

from typing import ClassVar

from studio.agent.tools.base.permission.permission import Permission

__all__ = ['Permissions']


class Permissions:
    #: Someone who may see the project's environments: deployments, their logs and the server.
    VIEW_ENVIRONMENT: ClassVar[Permission] = Permission(
        capability='can_view_project_environment',
        refusal=(
            "This person may not see the project's environments. Say so, and ask them to check with someone who "
            'manages the project.'
        ),
    )
    #: Someone who may change the project's environments: variables, environments and commands run on the server.
    MANAGE_ENVIRONMENT: ClassVar[Permission] = Permission(
        capability='can_manage_project_environment',
        refusal=(
            "This person may not change the project's environments. Say so, and ask them to check with someone who "
            'manages the project.'
        ),
    )
    #: Someone who may manage the project.
    MANAGE_PROJECT: ClassVar[Permission] = Permission(
        capability='can_manage_project',
        refusal='This person may not manage the project. Say so, and ask them to check with someone who manages it.',
    )
    #: Someone who may plan the project's sprints.
    MANAGE_SPRINTS: ClassVar[Permission] = Permission(
        capability='can_manage_sprints',
        refusal=(
            "This person may not plan the project's sprints. Say so, and ask them to check with someone who plans "
            'them.'
        ),
    )
