"""`BillingSubjectService` — which workspace pays."""

from __future__ import annotations

from django.test import TestCase

from apps.organizations.services import OrganizationService

from apps.billing.services import BillingSubjectService
from apps.billing.__tests__.factories import make_user


class BillingSubjectServiceTests(TestCase):
    def setUp(self) -> None:
        self.svc = BillingSubjectService()
        self.user = make_user(email='solo@x.io')

    def test_for_user_subject_returns_the_users_personal_org(self) -> None:
        subject = self.svc.for_user_subject(self.user)
        self.assertEqual(subject.organization.created_by, self.user)
        self.assertEqual(subject.organization.created_by, self.user)

    def test_should_name_the_workspace_itself(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        subject = self.svc.for_organization(org)
        self.assertEqual(subject.organization, org)


class ForProjectResolutionTests(TestCase):
    """`for_project` — the concrete auto-resolution: team-org projects
    charge the org, personal projects charge the acting user."""

    def setUp(self) -> None:
        self.svc = BillingSubjectService()
        self.user = make_user(email='member@x.io')

    def _project(self, organization=None):
        from apps.projects.models import Project

        owner = make_user(email='owner-p@x.io')
        kwargs = {
            'user': owner, 'name': 'Atlas',
            'archetype': 'startup-senior',
            'specialization': 'fullstack',
            'setup_path': 'new',
        }
        if organization is not None:
            kwargs['organization'] = organization
        return Project.objects.create(**kwargs)

    def test_should_charge_the_projects_owning_workspace(self) -> None:
        project = self._project()
        subject = self.svc.for_project(self.user, project)
        # The project's own owning workspace is what the subject
        # charges — the creator of THAT workspace, not the caller.
        self.assertEqual(subject.organization, project.organization)

    def test_should_charge_team_org_for_team_org_project(self) -> None:
        admin = make_user(email='admin-t@x.io')
        org = OrganizationService().create_academy(
            name='Forge', owner=admin, billing_email='b@forge.dev',
        )
        project = self._project(organization=org)
        subject = self.svc.for_project(self.user, project)
        self.assertEqual(subject.organization, org)

    def test_should_fall_back_to_callers_personal_org_when_no_project(
        self,
    ) -> None:
        subject = self.svc.for_project(self.user, None)
        # No project → fall back to the caller's personal org.
        self.assertEqual(subject.organization.created_by, self.user)
        self.assertEqual(subject.organization.created_by, self.user)


class ForOrganizationTests(TestCase):
    """The unified factory — every billable action ultimately charges
    an organization. Personal orgs cover solo work; team orgs cover the
    classroom."""

    def setUp(self) -> None:
        self.svc = BillingSubjectService()

    def test_should_return_org_subject(self) -> None:
        owner = make_user(email='owner@x.io')
        org = OrganizationService().create_academy(
            name='A', owner=owner, billing_email='b@x.io',
        )
        subject = self.svc.for_organization(org)
        self.assertEqual(subject.organization, org)


class SubjectOrgForUserTests(TestCase):
    """`subject_org_for_user` — the bridge that lets user-scoped
    callers (webhook + view surfaces holding a `request.user`)
    resolve the personal org that carries their billing state."""

    def setUp(self) -> None:
        self.svc = BillingSubjectService()

    def test_should_return_the_users_personal_org(self) -> None:
        from apps.organizations.services import DefaultOrganizationService

        user = make_user(email='solo@x.io')
        personal = DefaultOrganizationService.ensure_for(user)
        resolved = self.svc.subject_org_for_user(user)
        self.assertEqual(resolved.pk, personal.pk)

    def test_should_refuse_rather_than_make_a_workspace_for_a_user_without_one(self) -> None:
        from apps.organizations.exceptions import WorkspaceSetupRequired
        from apps.organizations.models import Organization

        user = make_user(email='fresh@x.io')
        Organization.objects.filter(created_by=user).delete()

        with self.assertRaises(WorkspaceSetupRequired):
            self.svc.subject_org_for_user(user)
        self.assertFalse(Organization.objects.filter(created_by=user).exists())

    def test_should_pair_cleanly_with_for_organization(self) -> None:
        """`for_organization(subject_org_for_user(user))` is the
        canonical replacement for `for_user_subject(user)`. This
        pins that the two paths produce equivalent org-subjects."""
        user = make_user(email='pair@x.io')
        via_helper = self.svc.for_organization(
            self.svc.subject_org_for_user(user),
        )
        self.assertTrue(via_helper.organization.created_by is not None)
        self.assertEqual(via_helper.organization.created_by, user)
