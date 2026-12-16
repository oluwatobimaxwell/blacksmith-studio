from __future__ import annotations

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIRequestFactory, force_authenticate

from apps.organizations.enums import (
    EnrollmentStatus,
    ManagerRole,
    ManagerStatus,
)
from apps.organizations.models import (
    Enrollment,
    Organization,
    OrganizationManager,
)
from apps.organizations.services import DefaultOrganizationService
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.projects.serializers import ProjectSerializer
from apps.users.models import CustomUser


def _make_user(email: str = 'apprentice@example.com') -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='hunter22', first_name='Ada',
    )


def _make_team_org(*, owner: CustomUser, name: str, slug: str) -> Organization:
    return Organization.objects.create(
        name=name,
        slug=slug,
        billing_email=f'billing@{slug}.io',
        created_by=owner,
    )


def _request_for(user: CustomUser):
    request = APIRequestFactory().post('/api/projects/')
    force_authenticate(request, user=user)
    request.user = user
    return request


class ProjectOrganizationDefaultTests(TestCase):
    def test_save_defaults_to_personal_org_when_unspecified(self) -> None:
        user = _make_user()
        project = Project.objects.create(
            user=user,
            name='Side Quest',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        personal = DefaultOrganizationService.ensure_for(user)
        self.assertEqual(project.organization_id, personal.id)


class ProjectSerializerOrganizationValidatorTests(TestCase):
    def setUp(self) -> None:
        self.user = _make_user(email='ap@example.com')
        self.other = _make_user(email='someone-else@example.com')
        self.personal = DefaultOrganizationService.ensure_for(self.user)
        self.other_personal = DefaultOrganizationService.ensure_for(self.other)
        self.team = _make_team_org(
            owner=self.other, name='Acme', slug='acme',
        )

    def _serialize(self, organization: Organization) -> ProjectSerializer:
        return ProjectSerializer(
            data={
                'name': 'Project X',
                'archetype': Archetype.STARTUP_SENIOR,
                'specialization': Specialization.FULLSTACK,
                'setup_path': SetupPath.NEW,
                'organization': str(organization.id),
            },
            context={'request': _request_for(self.user)},
        )

    def test_accepts_own_personal_org(self) -> None:
        ser = self._serialize(self.personal)
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_rejects_someone_elses_personal_org(self) -> None:
        ser = self._serialize(self.other_personal)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)

    def test_rejects_team_org_when_caller_has_no_role(self) -> None:
        ser = self._serialize(self.team)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)

    def test_rejects_team_org_when_caller_is_only_enrolled(self) -> None:
        """`can_manage_team_projects` is Owner / Admin — an enrolled
        apprentice can't seed a Project inside the team org anymore."""
        Enrollment.objects.create(
            user=self.user,
            organization=self.team,
            invited_email=self.user.email,
            status=EnrollmentStatus.ACTIVE,
        )
        ser = self._serialize(self.team)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)

    def test_rejects_team_org_when_caller_is_instructor(self) -> None:
        """Instructors handle classroom, not team-project topology."""
        OrganizationManager.objects.create(
            user=self.user,
            organization=self.team,
            role=ManagerRole.INSTRUCTOR,
            status=ManagerStatus.ACTIVE,
        )
        ser = self._serialize(self.team)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)

    def test_accepts_team_org_when_caller_is_admin(self) -> None:
        OrganizationManager.objects.create(
            user=self.user,
            organization=self.team,
            role=ManagerRole.ADMIN,
            status=ManagerStatus.ACTIVE,
        )
        ser = self._serialize(self.team)
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_accepts_team_org_when_caller_is_owner(self) -> None:
        OrganizationManager.objects.create(
            user=self.user,
            organization=self.team,
            role=ManagerRole.OWNER,
            status=ManagerStatus.ACTIVE,
        )
        ser = self._serialize(self.team)
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_rejects_team_org_with_only_invited_enrollment(self) -> None:
        Enrollment.objects.create(
            user=self.user,
            organization=self.team,
            invited_email=self.user.email,
            status=EnrollmentStatus.INVITED,
        )
        ser = self._serialize(self.team)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)


class ProjectMoveOrgGuardTests(TestCase):
    """PATCHing `organization` must not silently strand non-owner
    members in an org they don't belong to — the serializer refuses
    the move until the owner reconciles."""

    def setUp(self) -> None:
        self.owner = _make_user(email='owner@example.com')
        self.member = _make_user(email='member@example.com')
        self.source = _make_team_org(
            owner=self.owner, name='Source', slug='source',
        )
        self.target = _make_team_org(
            owner=self.owner, name='Target', slug='target',
        )
        # Owner needs `can_manage_team_projects` on both orgs to
        # create a project in / move it between them.
        for org in (self.source, self.target):
            OrganizationManager.objects.create(
                user=self.owner, organization=org,
                role=ManagerRole.OWNER,
                status=ManagerStatus.ACTIVE,
            )
        Enrollment.objects.create(
            user=self.owner, organization=self.source,
            invited_email=self.owner.email,
            status=EnrollmentStatus.ACTIVE,
        )
        Enrollment.objects.create(
            user=self.owner, organization=self.target,
            invited_email=self.owner.email,
            status=EnrollmentStatus.ACTIVE,
        )
        Enrollment.objects.create(
            user=self.member, organization=self.source,
            invited_email=self.member.email,
            status=EnrollmentStatus.ACTIVE,
        )
        self.project = Project.objects.create(
            user=self.owner,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
            organization=self.source,
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def _patch(self, target: Organization) -> ProjectSerializer:
        return ProjectSerializer(
            self.project,
            data={'organization': str(target.id)},
            partial=True,
            context={'request': _request_for(self.owner)},
        )

    def test_should_refuse_move_when_a_member_is_not_in_the_target_org(
        self,
    ) -> None:
        ser = self._patch(self.target)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)
        self.assertIn('member@example.com', str(ser.errors['organization']))

    def test_should_allow_move_when_every_member_is_in_the_target_org(
        self,
    ) -> None:
        Enrollment.objects.create(
            user=self.member, organization=self.target,
            invited_email=self.member.email,
            status=EnrollmentStatus.ACTIVE,
        )
        ser = self._patch(self.target)
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_should_ignore_removed_memberships_when_gating_the_move(
        self,
    ) -> None:
        ProjectMembership.objects.filter(
            project=self.project, user=self.member,
        ).update(removed_at=timezone.now())
        ser = self._patch(self.target)
        self.assertTrue(ser.is_valid(), msg=ser.errors)

    def test_should_refuse_move_to_personal_when_project_has_other_members(
        self,
    ) -> None:
        personal = DefaultOrganizationService.ensure_for(self.owner)
        ser = self._patch(personal)
        self.assertFalse(ser.is_valid())
        self.assertIn('organization', ser.errors)

    def test_should_allow_noop_patch_that_keeps_the_same_organization(
        self,
    ) -> None:
        ser = self._patch(self.source)
        self.assertTrue(ser.is_valid(), msg=ser.errors)
