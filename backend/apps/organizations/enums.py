"""Enums for the organizations app.

Pinned in `ENUM_NAME_OVERRIDES` (in `config/settings/base.py`) so the
generated TS client keeps stable names even if these classes move.
"""

from django.db import models


class ManagerRole(models.TextChoices):
    OWNER = 'owner', 'Owner'
    ADMIN = 'admin', 'Admin'
    INSTRUCTOR = 'instructor', 'Instructor'
    BILLING = 'billing', 'Billing'


class TeamRole(models.TextChoices):
    """Who somebody is in a team workspace. Everyone there is a member;
    Owner, Admin and Billing are the manager roles on top of it.
    `TeamRoles` keeps the two tables in step."""

    OWNER = 'owner', 'Owner'
    ADMIN = 'admin', 'Admin'
    BILLING = 'billing', 'Billing'
    MEMBER = 'member', 'Member'


class ManagerStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    INVITED = 'invited', 'Invited'
    REMOVED = 'removed', 'Removed'


class EnrollmentStatus(models.TextChoices):
    ACTIVE = 'active', 'Active'
    INVITED = 'invited', 'Invited'
    REMOVED = 'removed', 'Removed'


class WorkspaceApp(models.TextChoices):
    """The app a workspace is used in. Each workspace lives in exactly
    one, by its kind (`OrganizationKind.app`), and so do its projects."""

    TEAM = 'team', 'Team app'
    MAIN = 'main', 'Main app'


class OrganizationKind(models.TextChoices):
    """What a workspace is for. It decides which plans it can have,
    which trial it starts with, and what it has; what each kind has is
    answered here and nowhere else."""

    PERSONAL = 'personal', 'Personal'
    TEAM = 'team', 'Team'
    SCHOOL = 'school', 'School or bootcamp'
    HIRING = 'hiring', 'Hiring'

    @property
    def app(self) -> WorkspaceApp:
        """The app it is used in: a team's is the team app, every other
        kind's the main app. Neither app shows the other's workspaces."""
        return WorkspaceApp.TEAM if self is OrganizationKind.TEAM else WorkspaceApp.MAIN

    @property
    def has_members(self) -> bool:
        """Other people can join it and its projects. A personal
        workspace is one person's own."""
        return self is not OrganizationKind.PERSONAL

    @property
    def is_workplace(self) -> bool:
        """Its projects are the job, not training: a team's own work, or
        a candidate's work trial. Agents there are coworkers."""
        return self in (OrganizationKind.TEAM, OrganizationKind.HIRING)

    @property
    def has_meetings(self) -> bool:
        """Its projects hold meetings with their AI team: kickoffs,
        retros, growth reviews, a meeting in a channel. A team's do not;
        it works in the team app, which has none."""
        return self is not OrganizationKind.TEAM

    @property
    def meets_em(self) -> bool:
        """Its people talk to their EM before they start on a project. A
        team's do not: they make or join a project and go straight in, on
        the strictest archetype, with nobody to calibrate them."""
        return self is not OrganizationKind.TEAM


class WorkspaceRole(models.TextChoices):
    """Who somebody is in the workspace a project lives in. Read, never
    stored: composed from their manager row, their enrollment and their
    place on the project by `WorkspaceStandingService`."""

    OWN = 'own', 'Their own workspace'
    MANAGER = 'manager', 'Manager'
    MEMBER = 'member', 'Member'
    STUDENT = 'student', 'Student'
    CANDIDATE = 'candidate', 'Candidate'
