from __future__ import annotations

from apps.organizations.enums import WorkspaceRole

__all__ = ['ROLE_LINES']

#: Who the person is in the workspace. `{first}` is their name and
#: `{manager_role}` a manager's role, e.g. "instructor".
ROLE_LINES: dict[str, str] = {
    WorkspaceRole.OWN: '{first} owns this workspace; the project is theirs.',
    WorkspaceRole.MANAGER: (
        '{first} is a manager of this workspace ({manager_role}). They run it, and may '
        'be here to check on the work rather than to do it.'
    ),
    WorkspaceRole.MEMBER: '{first} is an engineer on this team, working on this project.',
    WorkspaceRole.STUDENT: '{first} is a student here, learning by building this project.',
    WorkspaceRole.CANDIDATE: '{first} is a candidate on a work trial. This project is their trial.',
}
