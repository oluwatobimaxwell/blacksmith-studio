"""Behaviour for `ProjectMembership` seeding and membership-based
access scoping.

Covers the owner-membership invariant on project create, the
`ProjectAccess` filters, and the cross-tenant rules on the project /
sprint / task HTTP surfaces: an active member sees the shared board,
a removed member and a stranger see nothing.
"""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.projects.access import ProjectAccess
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _project(user: CustomUser, name: str = 'Atlas') -> Project:
    return Project.objects.create(
        user=user, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class OwnerMembershipSeedingTests(TestCase):
    def test_should_create_active_owner_membership_on_project_create(self) -> None:
        owner = _user('owner@example.com')
        project = _project(owner)
        membership = project.memberships.get(user=owner)
        self.assertTrue(membership.is_active)
        self.assertTrue(membership.is_onboarded)

    def test_should_copy_project_archetype_and_focus_onto_owner_membership(self) -> None:
        owner = _user('owner@example.com')
        project = _project(owner)
        membership = project.memberships.get(user=owner)
        self.assertEqual(membership.archetype, project.archetype)
        self.assertEqual(membership.specialization, project.specialization)

    def test_should_not_duplicate_membership_on_project_update(self) -> None:
        owner = _user('owner@example.com')
        project = _project(owner)
        project.name = 'Atlas Renamed'
        project.save()
        self.assertEqual(project.memberships.count(), 1)


class ProjectAccessTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.stranger = _user('stranger@example.com')
        self.project = _project(self.owner)

    def test_should_include_project_for_active_member(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        self.assertIn(
            self.project, ProjectAccess.projects_for(self.member),
        )

    def test_should_exclude_project_for_removed_member(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            removed_at=timezone.now(),
        )
        self.assertNotIn(
            self.project, ProjectAccess.projects_for(self.member),
        )

    def test_should_exclude_project_for_non_member(self) -> None:
        self.assertNotIn(
            self.project, ProjectAccess.projects_for(self.stranger),
        )

    def test_should_fetch_project_for_member_via_get_project(self) -> None:
        self.assertEqual(
            ProjectAccess.get_project(self.owner, str(self.project.pk)),
            self.project,
        )

    def test_should_raise_for_non_member_via_get_project(self) -> None:
        with self.assertRaises(Project.DoesNotExist):
            ProjectAccess.get_project(self.stranger, str(self.project.pk))


class ProjectListScopingTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.stranger = _user('stranger@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def test_should_list_shared_project_for_active_member(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.get('/api/projects/')
        ids = [row['id'] for row in response.json()['results']]
        self.assertIn(str(self.project.pk), ids)

    def test_should_not_list_project_for_stranger(self) -> None:
        self.client.force_authenticate(self.stranger)
        response = self.client.get('/api/projects/')
        ids = [row['id'] for row in response.json()['results']]
        self.assertNotIn(str(self.project.pk), ids)

    def test_should_return_404_on_detail_for_removed_member(self) -> None:
        membership = self.project.memberships.get(user=self.member)
        membership.removed_at = timezone.now()
        membership.save(update_fields=['removed_at'])
        self.client.force_authenticate(self.member)
        response = self.client.get(f'/api/projects/{self.project.pk}/')
        self.assertEqual(response.status_code, 404)


class SprintScopingTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.stranger = _user('stranger@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, name='Sprint 1', number=1, code='ATL',
            start_date=today, end_date=today + timedelta(days=14),
        )

    def test_should_list_shared_sprint_for_active_member(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.get('/api/sprints/')
        ids = [row['id'] for row in response.json()['results']]
        self.assertIn(str(self.sprint.pk), ids)

    def test_should_not_list_sprint_for_stranger(self) -> None:
        self.client.force_authenticate(self.stranger)
        response = self.client.get('/api/sprints/')
        ids = [row['id'] for row in response.json()['results']]
        self.assertNotIn(str(self.sprint.pk), ids)


class MembershipSetupTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def test_should_set_member_archetype_and_focus_on_own_membership(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.post(
            f'/api/projects/{self.project.pk}/membership/setup/',
            {'archetype': 'craft-senior', 'specialization': 'backend'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)
        membership = self.project.memberships.get(user=self.member)
        self.assertEqual(membership.archetype, 'craft-senior')
        self.assertEqual(membership.specialization, 'backend')
        self.assertEqual(
            response.json()['my_membership']['archetype'], 'craft-senior',
        )

    def test_should_not_touch_project_level_fields(self) -> None:
        self.client.force_authenticate(self.member)
        self.client.post(
            f'/api/projects/{self.project.pk}/membership/setup/',
            {'archetype': 'craft-senior', 'specialization': 'backend'},
            format='json',
        )
        self.project.refresh_from_db()
        self.assertEqual(self.project.archetype, 'startup-senior')
        self.assertEqual(self.project.specialization, 'fullstack')

    def test_should_expose_my_membership_on_project_detail(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.get(f'/api/projects/{self.project.pk}/')
        body = response.json()['my_membership']
        self.assertFalse(body['is_owner'])
        self.assertIsNone(body['onboarding_completed_at'])


class SprintLifecycleOwnerOnlyTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, name='Sprint 1', number=1, code='ATL',
            start_date=today, end_date=today + timedelta(days=14),
        )

    def test_should_block_member_from_deleting_a_sprint(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.delete(f'/api/sprints/{self.sprint.pk}/')
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Sprint.objects.filter(pk=self.sprint.pk).exists())

    def test_should_block_member_from_archiving_a_sprint(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.post(
            f'/api/sprints/{self.sprint.pk}/archive/',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_let_owner_delete_a_planned_sprint(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'/api/sprints/{self.sprint.pk}/')
        self.assertEqual(response.status_code, 204)


class NoteAuthorGuardTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def _create_note(self, user) -> str:
        self.client.force_authenticate(user)
        response = self.client.post(
            '/api/projects/notes/',
            {'project_id': str(self.project.pk), 'body': 'watch the dedup'},
            format='json',
        )
        self.assertEqual(response.status_code, 201)
        return response.json()['id']

    def test_should_block_member_from_editing_another_members_note(self) -> None:
        note_id = self._create_note(self.owner)
        self.client.force_authenticate(self.member)
        response = self.client.patch(
            f'/api/projects/notes/{note_id}/',
            {'body': 'rewritten'},
            format='json',
        )
        self.assertEqual(response.status_code, 404)

    def test_should_let_author_edit_their_own_note(self) -> None:
        note_id = self._create_note(self.member)
        self.client.force_authenticate(self.member)
        response = self.client.patch(
            f'/api/projects/notes/{note_id}/',
            {'body': 'rewritten'},
            format='json',
        )
        self.assertEqual(response.status_code, 200)

    def test_should_let_owner_delete_a_members_note(self) -> None:
        note_id = self._create_note(self.member)
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'/api/projects/notes/{note_id}/')
        self.assertEqual(response.status_code, 204)

    def test_should_still_share_note_reads_across_members(self) -> None:
        note_id = self._create_note(self.owner)
        self.client.force_authenticate(self.member)
        response = self.client.get(
            f'/api/projects/notes/{note_id}/',
        )
        self.assertEqual(response.status_code, 200)


class SerializerContextRegressionTests(APITestCase):
    def test_should_include_my_membership_in_intro_complete_response(self) -> None:
        owner = _user('owner@example.com')
        project = _project(owner)
        self.client.force_authenticate(owner)
        response = self.client.post(
            f'/api/projects/{project.pk}/intro/complete/',
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()['my_membership']
        self.assertIsNotNone(body)
        self.assertTrue(body['is_owner'])


class ProjectMutationOwnerOnlyTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )

    def test_should_block_member_from_deleting_the_project(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.delete(f'/api/projects/{self.project.pk}/')
        self.assertEqual(response.status_code, 403)
        self.assertTrue(Project.objects.filter(pk=self.project.pk).exists())

    def test_should_block_member_from_patching_the_project(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.patch(
            f'/api/projects/{self.project.pk}/',
            {'name': 'Hijacked'}, format='json',
        )
        self.assertEqual(response.status_code, 403)
        self.project.refresh_from_db()
        self.assertEqual(self.project.name, 'Atlas')


    def test_should_let_owner_patch_the_project(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.patch(
            f'/api/projects/{self.project.pk}/',
            {'name': 'Renamed'}, format='json',
        )
        self.assertEqual(response.status_code, 200)

    def test_should_let_owner_delete_the_project(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'/api/projects/{self.project.pk}/')
        self.assertEqual(response.status_code, 204)

    def _seed_team_org_project(self, org_founder_email: str):
        """Reparent `self.project` into a fresh team org owned by
        `org_founder_email`. Returns (team_org, org_founder)."""
        from apps.organizations.services import OrganizationService

        founder = _user(org_founder_email)
        team_org = OrganizationService().create_academy(
            name='Acme', owner=founder, billing_email='b@x.io',
        )
        self.project.organization = team_org
        self.project.save(update_fields=['organization', 'updated_at'])
        return team_org, founder

    def _join_project_roster(self, user) -> None:
        """The view's queryset filters by `ProjectAccess.projects_for`
        (an active membership), so any actor the test authenticates
        as needs a roster row. The org side does not auto-grant
        project memberships — org managers land on the roster
        through the standard assignment flow, same as apprentices."""
        ProjectMembership.objects.create(project=self.project, user=user)

    def test_should_let_org_owner_patch_a_project_they_did_not_create(self) -> None:
        """Project mutation is gated by `can_manage_project` — an org
        owner running on a team org can manage every project placed in
        their org, even one they did not personally create."""
        team_org, org_owner = self._seed_team_org_project(
            'org-owner@example.com',
        )
        self._join_project_roster(org_owner)

        self.client.force_authenticate(org_owner)
        response = self.client.patch(
            f'/api/projects/{self.project.pk}/',
            {'name': 'Renamed by org owner'}, format='json',
        )
        self.assertEqual(response.status_code, 200)
        self.project.refresh_from_db()
        self.assertEqual(self.project.name, 'Renamed by org owner')

    def test_should_let_org_admin_patch_a_project_they_did_not_create(self) -> None:
        """Same widening as above for the admin role — admins are
        bundled with owners across every top-tier org capability."""
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager

        team_org, _founder = self._seed_team_org_project(
            'founder@example.com',
        )
        admin = _user('admin@example.com')
        OrganizationManager.objects.create(
            organization=team_org, user=admin,
            role=ManagerRole.ADMIN, status=ManagerStatus.ACTIVE,
        )
        self._join_project_roster(admin)

        self.client.force_authenticate(admin)
        response = self.client.patch(
            f'/api/projects/{self.project.pk}/',
            {'name': 'Renamed by admin'}, format='json',
        )
        self.assertEqual(response.status_code, 200)

    def test_should_still_block_org_instructor_from_patching(self) -> None:
        """`can_manage_project` intentionally excludes instructors —
        top-tier governance stays owner+admin per the org capability
        model."""
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager

        team_org, _founder = self._seed_team_org_project(
            'founder2@example.com',
        )
        instructor = _user('instructor@example.com')
        OrganizationManager.objects.create(
            organization=team_org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        self._join_project_roster(instructor)

        self.client.force_authenticate(instructor)
        response = self.client.patch(
            f'/api/projects/{self.project.pk}/',
            {'name': 'Should not stick'}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_return_404_when_membership_setup_after_removal(self) -> None:
        membership = self.project.memberships.get(user=self.member)
        membership.removed_at = timezone.now()
        membership.save(update_fields=['removed_at'])
        self.client.force_authenticate(self.member)
        response = self.client.post(
            f'/api/projects/{self.project.pk}/membership/setup/',
            {'archetype': 'craft-senior', 'specialization': 'backend'},
            format='json',
        )
        # Removed member is out of the queryset entirely → 404 from get_object.
        self.assertEqual(response.status_code, 404)


class TrainingIdentityDisplayTests(TestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.project = _project(self.owner)  # startup-senior / fullstack
        self.member = _user('member@example.com')

    def test_should_return_project_labels_for_owner(self) -> None:
        archetype, focus = ProjectAccess.training_identity_display(
            self.owner, self.project,
        )
        self.assertEqual(archetype, 'Startup Senior')
        self.assertEqual(focus, 'Full-stack')

    def test_should_return_member_own_labels_when_set(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            archetype=Archetype.BIG_TECH_SENIOR,
            specialization=Specialization.BACKEND,
        )
        archetype, focus = ProjectAccess.training_identity_display(
            self.member, self.project,
        )
        self.assertEqual(archetype, 'Big-Tech Senior')
        self.assertEqual(focus, 'Backend')

    def test_should_fall_back_to_project_labels_when_member_unset(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        archetype, focus = ProjectAccess.training_identity_display(
            self.member, self.project,
        )
        self.assertEqual(archetype, 'Startup Senior')
        self.assertEqual(focus, 'Full-stack')


class HasProjectCapabilityBridgeTests(TestCase):
    """DRF-bridge boundary — subtle behaviours the HTTP layer depends
    on: unknown project id must NOT 403 (so the view surfaces a 404),
    known id must run the capability check, and the read/write split
    (view vs. manage) is expressed as two distinct capabilities."""

    def setUp(self) -> None:
        from types import SimpleNamespace

        self.owner = _user('owner@example.com')
        self.stranger = _user('stranger@example.com')
        self.project = _project(self.owner)
        self._SimpleNamespace = SimpleNamespace

    def _shim(self, user, path_kwargs):
        request = self._SimpleNamespace(user=user, method='GET')
        view = self._SimpleNamespace(kwargs=path_kwargs)
        return request, view

    def test_should_pass_when_project_id_does_not_match_any_project(
        self,
    ) -> None:
        """Unknown project id → permission passes so the view can
        return 404. A 403 would leak that the id is real to any
        stranger poking around."""
        from apps.projects.permissions import CanManageProjectPermission

        request, view = self._shim(
            self.stranger,
            {'project_id': '00000000-0000-0000-0000-000000000000'},
        )
        self.assertTrue(
            CanManageProjectPermission().has_permission(request, view),
        )

    def test_should_deny_when_project_id_is_missing_from_kwargs(self) -> None:
        """No project id in the URL → capability denies via its own
        'No project in scope' reason."""
        from apps.projects.permissions import CanManageProjectPermission

        request, view = self._shim(self.stranger, {})
        self.assertFalse(
            CanManageProjectPermission().has_permission(request, view),
        )

    def test_should_allow_project_owner_on_can_manage_project(self) -> None:
        from apps.projects.permissions import CanManageProjectPermission

        request, view = self._shim(
            self.owner, {'project_id': str(self.project.pk)},
        )
        self.assertTrue(
            CanManageProjectPermission().has_permission(request, view),
        )

    def test_should_deny_stranger_on_can_manage_project(self) -> None:
        from apps.projects.permissions import CanManageProjectPermission

        request, view = self._shim(
            self.stranger, {'project_id': str(self.project.pk)},
        )
        self.assertFalse(
            CanManageProjectPermission().has_permission(request, view),
        )

    def test_should_split_view_vs_manage_for_org_instructor(self) -> None:
        """The two-capability split is why an instructor sees the
        roster GET but can't POST — the endpoints wire view vs.
        manage distinctly. Without this split, either instructor
        loses read access OR they gain write authority."""
        from apps.organizations.enums import ManagerRole, ManagerStatus
        from apps.organizations.models import OrganizationManager
        from apps.organizations.services import OrganizationService

        from apps.projects.permissions import (
            CanManageProjectPermission,
            CanViewProjectPermission,
        )

        team_org = OrganizationService().create_academy(
            name='Acme', owner=_user('founder@example.com'),
            billing_email='b@x.io',
        )
        self.project.organization = team_org
        self.project.save(update_fields=['organization', 'updated_at'])
        instructor = _user('instructor@example.com')
        OrganizationManager.objects.create(
            organization=team_org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )

        request, view = self._shim(
            instructor, {'project_id': str(self.project.pk)},
        )
        self.assertTrue(
            CanViewProjectPermission().has_permission(request, view),
        )
        self.assertFalse(
            CanManageProjectPermission().has_permission(request, view),
        )

    def test_should_respect_view_project_url_kwarg_override(self) -> None:
        """A view whose URL uses `pk` (not `project_id`) sets
        `project_url_kwarg = 'pk'`; the bridge lifts from that key."""
        from apps.projects.permissions import CanManageProjectPermission

        request = self._SimpleNamespace(user=self.owner, method='GET')
        view = self._SimpleNamespace(
            kwargs={'pk': str(self.project.pk)},
            project_url_kwarg='pk',
        )
        self.assertTrue(
            CanManageProjectPermission().has_permission(request, view),
        )


class EffectiveTrainingIdentitySerializerTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)  # startup-senior / fullstack

    def _get(self, user):
        self.client.force_authenticate(user)
        return self.client.get(f'/api/projects/{self.project.pk}/').json()

    def test_should_return_member_own_identity_without_touching_project(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
            archetype='big-tech-senior', specialization='backend',
        )
        body = self._get(self.member)
        self.assertEqual(body['effective_archetype'], 'big-tech-senior')
        self.assertEqual(body['effective_specialization'], 'backend')
        # The project-level fields stay the owner's.
        self.assertEqual(body['archetype'], 'startup-senior')
        self.assertEqual(body['specialization'], 'fullstack')

    def test_should_fall_back_to_project_for_owner(self) -> None:
        body = self._get(self.owner)
        self.assertEqual(body['effective_archetype'], 'startup-senior')
        self.assertEqual(body['effective_specialization'], 'fullstack')

    def test_should_fall_back_to_project_when_member_has_no_picks(self) -> None:
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        body = self._get(self.member)
        self.assertEqual(body['effective_archetype'], 'startup-senior')
        self.assertEqual(body['effective_specialization'], 'fullstack')
