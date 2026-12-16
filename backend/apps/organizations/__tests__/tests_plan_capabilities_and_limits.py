"""The workspace's plan as the organisation sees it: its standing beside
the role capabilities, and no cap on how many people a project holds."""

from __future__ import annotations

from django.test import override_settings
from rest_framework.test import APITestCase

from config.test_runner import no_signup_workspace

from apps.billing.__tests__.factories import make_academy_subject, make_subject, make_user, upgrade_subject_to_plan
from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment
from apps.projects.models import Archetype, Project, ProjectMembership, SetupPath, Specialization
from apps.projects.services import ProjectMembershipService


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class OrganizationPlanTests(APITestCase):
    def setUp(self) -> None:
        with no_signup_workspace():
            self.admin = make_user(email='admin@forge.dev')
        # A school starts with no plan; this one has chosen one.
        self.subject = make_academy_subject(owner=self.admin)
        upgrade_subject_to_plan(self.subject, 'school_starter')
        self.org = self.subject.organization
        self.project = Project.objects.create(
            user=self.admin, name='Atlas', organization=self.org,
            archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )

    def enrolled(self, email: str):
        user = make_user(email=email)
        Enrollment.objects.create(organization=self.org, user=user, status=EnrollmentStatus.ACTIVE)
        return user

    def test_should_list_the_workspaces_standing_beside_the_roles(self) -> None:
        self.client.force_authenticate(self.admin)

        capabilities = self.client.get(f'/api/organizations/{self.org.pk}/capabilities/').json()['capabilities']

        self.assertTrue(capabilities['can_manage_billing']['state'])
        self.assertTrue(capabilities['plan.can_create']['state'])
        self.assertNotIn('plan.live_preview', capabilities)
        self.assertNotIn('can_manage_project', capabilities)

    def test_should_put_as_many_people_on_a_project_as_the_workspace_has(self) -> None:
        for n in range(6):
            ProjectMembershipService().assign(project=self.project, user=self.enrolled(f'dev{n}@forge.dev'))

        self.assertGreaterEqual(ProjectMembership.objects.active().filter(project=self.project).count(), 6)

    def test_should_invite_someone_straight_onto_a_project(self) -> None:
        self.client.force_authenticate(self.admin)

        response = self.client.post(
            f'/api/organizations/{self.org.pk}/enrollments/invite/',
            {'email': 'new@forge.dev', 'project_id': str(self.project.pk)}, format='json',
        )

        self.assertEqual(response.status_code, 201)


class PersonalWorkspaceMembersTests(APITestCase):
    def test_should_refuse_inviting_anyone_to_a_personal_workspace(self) -> None:
        owner = make_user(email='solo@x.io')
        subject = make_subject(owner)
        self.client.force_authenticate(owner)

        response = self.client.post(
            f'/api/organizations/{subject.organization.pk}/enrollments/invite/', {'email': 'one@x.io'}, format='json',
        )

        self.assertEqual(response.status_code, 403)
