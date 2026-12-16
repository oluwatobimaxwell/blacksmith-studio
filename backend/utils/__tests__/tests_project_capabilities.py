"""Behaviour matrix for the project-scoped capabilities.

Mirrors `tests_org_capabilities.py` — a data-driven table of
(source, capability, expected) so widening the allowlist (or adding
a new capability) collapses to one row per pair. Every row runs as
its own test method so failures surface individually."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import TestCase
from django.utils import timezone

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.projects.models import (
    Archetype, Project, ProjectMembership, SetupPath, Specialization,
)
from apps.users.models import CustomUser
from utils.capabilities import Capabilities


# Sources of authority the project capability recognises. Each row is
# labelled by the "kind" it represents so the failure message reads
# in product terms, not code.
_SOURCE_MATRIX: dict[tuple[str, str], bool] = {
    # can_manage_project — project owner + org owner + admin allowed.
    # Instructor / billing / plain enrolled member / random outsider
    # denied.
    ('project_owner', 'can_manage_project'): True,
    ('org_owner', 'can_manage_project'): True,
    ('org_admin', 'can_manage_project'): True,
    ('org_instructor', 'can_manage_project'): False,
    ('org_billing', 'can_manage_project'): False,
    ('outsider', 'can_manage_project'): False,

    # can_view_project — read-only. Same allow-list as
    # can_manage_project plus instructor, so member-insight reads
    # (roster GET, standups feed) work for the seat that coaches
    # the apprentice without granting write authority.
    ('project_owner', 'can_view_project'): True,
    ('org_owner', 'can_view_project'): True,
    ('org_admin', 'can_view_project'): True,
    ('org_instructor', 'can_view_project'): True,
    ('org_billing', 'can_view_project'): False,
    ('outsider', 'can_view_project'): False,

    # can_manage_sprints — inherits can_manage_project for now, so the
    # same seats plan sprints.
    ('project_owner', 'can_manage_sprints'): True,
    ('org_owner', 'can_manage_sprints'): True,
    ('org_admin', 'can_manage_sprints'): True,
    ('org_instructor', 'can_manage_sprints'): False,
    ('org_billing', 'can_manage_sprints'): False,
    ('outsider', 'can_manage_sprints'): False,
    ('project_member', 'can_manage_project'): False,
    ('project_member', 'can_view_project'): False,
    ('project_member', 'can_manage_sprints'): False,

    # can_view_project_environment, can_manage_project_environment —
    # the project's environments. Its managers, for now: project owner, org
    # owner and admin; not an instructor, billing, a plain member or an
    # outsider.
    ('project_owner', 'can_view_project_environment'): True,
    ('org_owner', 'can_view_project_environment'): True,
    ('org_admin', 'can_view_project_environment'): True,
    ('org_instructor', 'can_view_project_environment'): False,
    ('project_member', 'can_view_project_environment'): False,
    ('org_billing', 'can_view_project_environment'): False,
    ('outsider', 'can_view_project_environment'): False,
    ('project_owner', 'can_manage_project_environment'): True,
    ('org_owner', 'can_manage_project_environment'): True,
    ('org_admin', 'can_manage_project_environment'): True,
    ('org_instructor', 'can_manage_project_environment'): False,
    ('project_member', 'can_manage_project_environment'): False,
    ('org_billing', 'can_manage_project_environment'): False,
    ('outsider', 'can_manage_project_environment'): False,
}


def _make_user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='U')


def _request_for(user: CustomUser) -> object:
    return SimpleNamespace(user=user)


class ProjectCapabilityMatrixTests(TestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        # Founder created the org — becomes its owner + also owns the
        # project so `project_owner` and `org_owner` are separate rows
        # driven by different users.
        cls.org_founder = _make_user('org-founder@x.io')
        cls.org = OrganizationService().create_academy(
            name='Matrix', owner=cls.org_founder, billing_email='b@x.io',
        )

        # A separate apprentice owns the project — the ORG owner and
        # PROJECT owner are different users so the matrix can prove
        # each source works independently.
        cls.project_owner = _make_user('project-owner@x.io')
        cls.project = Project.objects.create(
            user=cls.project_owner,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=cls.org,
        )

        cls.users_by_source: dict[str, CustomUser] = {
            'project_owner': cls.project_owner,
            'org_owner': cls.org_founder,
        }
        for role, key in (
            (ManagerRole.ADMIN, 'org_admin'),
            (ManagerRole.INSTRUCTOR, 'org_instructor'),
            (ManagerRole.BILLING, 'org_billing'),
        ):
            user = _make_user(f'{key}@x.io')
            OrganizationManager.objects.create(
                organization=cls.org,
                user=user,
                role=role,
                status=ManagerStatus.ACTIVE,
                accepted_at=timezone.now(),
            )
            cls.users_by_source[key] = user
        cls.users_by_source['outsider'] = _make_user('outsider@x.io')
        member = _make_user('member@x.io')
        ProjectMembership.objects.create(project=cls.project, user=member)
        cls.users_by_source['project_member'] = member

    def _check(self, source: str, slug: str) -> bool:
        user = self.users_by_source[source]
        return (
            Capabilities(_request_for(user))
            .check(slug, project=self.project)
            .state
        )


def _register_matrix_tests() -> None:
    for (source, slug), expected in _SOURCE_MATRIX.items():
        outcome = 'allow' if expected else 'deny'
        method_name = f'test_should_{outcome}_{slug}_for_{source}'

        def _test(
            self, source=source, slug=slug, expected=expected,
        ) -> None:
            actual = self._check(source, slug)
            self.assertEqual(
                actual, expected,
                msg=(
                    f'Expected {slug} to '
                    f'{"allow" if expected else "deny"} {source}, '
                    f'got {actual}.'
                ),
            )

        _test.__name__ = method_name
        setattr(ProjectCapabilityMatrixTests, method_name, _test)


_register_matrix_tests()


class SprintManagementCapabilityTests(TestCase):
    def test_should_inherit_project_management_for_now(self) -> None:
        from utils.capabilities.project import CanManageProject, CanManageSprints

        self.assertTrue(issubclass(CanManageSprints, CanManageProject))
        self.assertIs(Capabilities.registered()['can_manage_sprints'], CanManageSprints)
        self.assertEqual(CanManageSprints.ALLOWED_ORG_ROLES, CanManageProject.ALLOWED_ORG_ROLES)


class ProjectCapabilityEdgeCases(TestCase):
    """Edge cases the data-driven matrix isn't ideal for."""

    def test_should_deny_when_no_project_in_scope(self) -> None:
        user = _make_user('any@x.io')
        result = Capabilities(_request_for(user)).check(
            'can_manage_project',
        )
        self.assertFalse(result.state)
        self.assertIn('No project in scope', result.reason)

    def test_should_deny_when_manager_row_is_not_active(self) -> None:
        """A soft-removed manager row must NOT carry authority — the
        capability filters on `status='active'`."""
        founder = _make_user('founder@x.io')
        org = OrganizationService().create_academy(
            name='Acme', owner=founder, billing_email='b@x.io',
        )
        project_owner = _make_user('project-owner@x.io')
        project = Project.objects.create(
            user=project_owner, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=org,
        )
        removed_admin = _make_user('ex-admin@x.io')
        OrganizationManager.objects.create(
            organization=org, user=removed_admin,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.REMOVED,
        )
        allowed = Capabilities(_request_for(removed_admin)).allows(
            'can_manage_project', project=project,
        )
        self.assertFalse(allowed)
