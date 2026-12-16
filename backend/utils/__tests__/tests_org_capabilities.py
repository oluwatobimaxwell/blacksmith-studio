"""Role × capability matrix for the six org-scoped capabilities.

One case per (role, capability, expected state). Kept as a data table
so adding a new role or capability collapses to one new row per
combination rather than a whole new test method."""

from __future__ import annotations

from types import SimpleNamespace

from django.test import TestCase
from django.utils import timezone

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.users.models import CustomUser
from utils.capabilities import Capabilities


# What every role can/can't do. Rows added here need matching entries
# in the concrete capability classes' `_ALLOWED_ROLES`.
ROLE_MATRIX: dict[tuple[str, str], bool] = {
    # can_manage_members
    ('owner', 'can_manage_members'): True,
    ('admin', 'can_manage_members'): True,
    ('instructor', 'can_manage_members'): True,
    ('billing', 'can_manage_members'): False,

    # can_manage_team_projects
    ('owner', 'can_manage_team_projects'): True,
    ('admin', 'can_manage_team_projects'): True,
    ('instructor', 'can_manage_team_projects'): False,
    ('billing', 'can_manage_team_projects'): False,

    # can_manage_managers
    ('owner', 'can_manage_managers'): True,
    ('admin', 'can_manage_managers'): True,
    ('instructor', 'can_manage_managers'): False,
    ('billing', 'can_manage_managers'): False,

    # can_manage_org_settings
    ('owner', 'can_manage_org_settings'): True,
    ('admin', 'can_manage_org_settings'): True,
    ('instructor', 'can_manage_org_settings'): False,
    ('billing', 'can_manage_org_settings'): False,

    # can_manage_billing — admin now carries the same authority as
    # owner across every capability, so it also gets billing.
    ('owner', 'can_manage_billing'): True,
    ('admin', 'can_manage_billing'): True,
    ('instructor', 'can_manage_billing'): False,
    ('billing', 'can_manage_billing'): True,

    # can_manage_org_danger — admin bundled with owner; destructive
    # invariants (last-owner demotion) still guarded at the service
    # layer, not by role gating.
    ('owner', 'can_manage_org_danger'): True,
    ('admin', 'can_manage_org_danger'): True,
    ('instructor', 'can_manage_org_danger'): False,
    ('billing', 'can_manage_org_danger'): False,
}


def _make_user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x', first_name='U')


def _request_for(user: CustomUser) -> object:
    return SimpleNamespace(user=user)


class OrgCapabilityMatrixTests(TestCase):
    """One class + one test per (role, capability) combo — the loop
    below emits methods on the class so pytest / unittest surface each
    row as its own assertion."""

    @classmethod
    def setUpTestData(cls) -> None:
        cls.founder = _make_user('founder@x.io')
        cls.org = OrganizationService().create_academy(
            name='Matrix', owner=cls.founder, billing_email='b@x.io',
        )
        cls.users_by_role: dict[str, CustomUser] = {}
        # The founder already has an owner row from create_academy.
        cls.users_by_role[ManagerRole.OWNER] = cls.founder
        for role in (ManagerRole.ADMIN, ManagerRole.INSTRUCTOR, ManagerRole.BILLING):
            user = _make_user(f'{role}@x.io')
            OrganizationManager.objects.create(
                organization=cls.org,
                user=user,
                role=role,
                status=ManagerStatus.ACTIVE,
                accepted_at=timezone.now(),
            )
            cls.users_by_role[role] = user

    def _check(self, role: str, slug: str) -> bool:
        user = self.users_by_role[role]
        caps = Capabilities(_request_for(user))
        return caps.check(slug, organization=self.org).state


def _register_matrix_tests() -> None:
    """Emit a `test_should_...` method on `OrgCapabilityMatrixTests`
    for every (role, capability) pair so each surfaces individually."""
    for (role, slug), expected in ROLE_MATRIX.items():
        outcome = 'allow' if expected else 'deny'
        method_name = f'test_should_{outcome}_{slug}_for_{role}'

        def _test(self, role=role, slug=slug, expected=expected) -> None:
            actual = self._check(role, slug)
            self.assertEqual(
                actual, expected,
                msg=(
                    f'Expected {slug} to {"allow" if expected else "deny"} '
                    f'{role}, got {actual}.'
                ),
            )

        _test.__name__ = method_name
        setattr(OrgCapabilityMatrixTests, method_name, _test)


_register_matrix_tests()
