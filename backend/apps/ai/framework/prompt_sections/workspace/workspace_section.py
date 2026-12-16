from __future__ import annotations

from apps.organizations.enums import ManagerRole, OrganizationKind

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection, user_first_name
from apps.ai.framework.prompt_sections.workspace.kind_purposes import KIND_PURPOSES
from apps.ai.framework.prompt_sections.workspace.role_lines import ROLE_LINES

__all__ = ['WorkspaceContextSection']


class WorkspaceContextSection(PromptSection):
    """What the workspace is for, and who the person is in it."""

    def render(self, ctx: AgentContext) -> str:
        standing = ctx.standing
        if standing is None:
            return ''
        role = ROLE_LINES[standing.role].format(
            first=user_first_name(ctx.user),
            manager_role=ManagerRole(standing.manager_role).label.lower() if standing.manager_role else '',
        )
        kind = OrganizationKind(standing.kind)
        return '\n'.join([
            'WORKSPACE',
            f'- {standing.workspace_name} is a {kind.label.lower()} workspace. {KIND_PURPOSES[kind]}',
            f'- {role}',
        ])
