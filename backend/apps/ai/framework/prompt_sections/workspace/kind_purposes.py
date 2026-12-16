from __future__ import annotations

from apps.organizations.enums import OrganizationKind

__all__ = ['KIND_PURPOSES']

#: What each kind of workspace is for, told to every agent in it.
KIND_PURPOSES: dict[str, str] = {
    OrganizationKind.PERSONAL: (
        "One person's own workspace. They build their own projects with "
        'this team to grow as an engineer.'
    ),
    OrganizationKind.TEAM: (
        "A company's engineering team doing its real work. Its projects "
        "are the team's product: the deadlines, the users and the code "
        'are real.'
    ),
    OrganizationKind.SCHOOL: (
        'A school or bootcamp. Its students learn by building projects '
        'with this team, and their instructors follow how they grow.'
    ),
    OrganizationKind.HIRING: (
        'A company hiring engineers through work trials. A candidate '
        'builds a project with this team so the company can see how they '
        'work before deciding.'
    ),
}
