"""Behaviour for admin-scoped project-member assignment.

Service rules (team-org gate, enrollment gate, reactivate-on-reassign,
owner protection) plus the HTTP surface: org owner/admin can manage
the roster, non-managers cannot, and members see the roster via the
project surface.
"""

from __future__ import annotations

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.billing.models import Subscription, SubscriptionStatus
from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus, OrganizationKind
from apps.organizations.models import Enrollment, Organization, OrganizationManager
from apps.projects.models import (
    Archetype,
    Project,
    SetupPath,
    Specialization,
)
from apps.projects.services import (
    AlreadyMember,
    CannotRemoveOwner,
    ProjectMembershipService,
    ProjectNotInTeamOrg,
    ProjectTakesNoMembers,
    UserNotEnrolled,
)
from apps.organizations.__tests__.factories import make_workspace
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _team_org(admin: CustomUser) -> Organization:
    org = Organization.objects.create(
        name='Forge Team', slug='forge-team', kind=OrganizationKind.TEAM, created_by=admin,
        billing_email='billing@forge.dev',
    )
    OrganizationManager.objects.create(
        organization=org, user=admin,
        role=ManagerRole.OWNER, status=ManagerStatus.ACTIVE,
    )
    return org


def _enroll(org: Organization, user: CustomUser) -> Enrollment:
    return Enrollment.objects.create(
        organization=org, user=user, status=EnrollmentStatus.ACTIVE,
    )


def _org_project(owner: CustomUser, org: Organization) -> Project:
    return Project.objects.create(
        user=owner, name='Atlas', organization=org,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class ProjectMembershipServiceTests(TestCase):
    def setUp(self) -> None:
        self.admin = _user('admin@forge.dev')
        self.owner = _user('owner@forge.dev')
        self.member = _user('member@forge.dev')
        self.org = _team_org(self.admin)
        _enroll(self.org, self.owner)
        _enroll(self.org, self.member)
        self.project = _org_project(self.owner, self.org)
        self.service = ProjectMembershipService()

    def test_should_assign_enrolled_user_to_team_org_project(self) -> None:
        membership = self.service.assign(
            project=self.project, user=self.member,
        )
        self.assertTrue(membership.is_active)
        self.assertFalse(membership.is_onboarded)

    def test_should_reject_assignment_on_a_personal_workspace_project(self) -> None:
        solo = _user('solo@example.com')
        solo_project = Project.objects.create(
            user=solo, name='Side',
            archetype=Archetype.CRAFT_SENIOR,
            specialization=Specialization.BACKEND,
            setup_path=SetupPath.NEW,
        )
        with self.assertRaises(ProjectTakesNoMembers):
            self.service.assign(project=solo_project, user=self.member)

    def test_should_reject_assignment_of_unenrolled_user(self) -> None:
        outsider = _user('outsider@example.com')
        with self.assertRaises(UserNotEnrolled):
            self.service.assign(project=self.project, user=outsider)

    def test_should_reject_duplicate_assignment(self) -> None:
        self.service.assign(project=self.project, user=self.member)
        with self.assertRaises(AlreadyMember):
            self.service.assign(project=self.project, user=self.member)

    def test_should_reactivate_removed_membership_on_reassign(self) -> None:
        membership = self.service.assign(
            project=self.project, user=self.member,
        )
        self.service.remove(membership)
        reassigned = self.service.assign(
            project=self.project, user=self.member,
        )
        self.assertEqual(reassigned.pk, membership.pk)
        self.assertTrue(reassigned.is_active)

    def test_should_refuse_to_remove_the_owner(self) -> None:
        owner_membership = self.project.memberships.get(user=self.owner)
        with self.assertRaises(CannotRemoveOwner):
            self.service.remove(owner_membership)

    def test_should_evict_from_project_channels_on_remove(self) -> None:
        from apps.ai.models import (
            Conversation, ConversationKind, ConversationParticipant,
        )

        channel = Conversation.objects.create(
            project=self.project, kind=ConversationKind.CHANNEL,
            title='#general', created_by_user=self.owner,
        )
        membership = self.service.assign(
            project=self.project, user=self.member,
        )
        self.assertTrue(
            ConversationParticipant.objects.filter(
                conversation=channel, user=self.member,
            ).exists(),
        )
        self.service.remove(membership)
        self.assertFalse(
            ConversationParticipant.objects.filter(
                conversation=channel, user=self.member,
            ).exists(),
        )

    def test_should_queue_repo_access_revoke_on_remove(self) -> None:
        from unittest import mock

        membership = self.service.assign(
            project=self.project, user=self.member,
        )
        with mock.patch(
            'apps.github.tasks.revoke_project_repo_access.delay',
        ) as revoke_delay, self.captureOnCommitCallbacks(execute=True):
            self.service.remove(membership)
        revoke_delay.assert_called_once_with(
            str(self.project.pk), self.member.pk,
        )

    def test_should_notify_the_assigned_member(self) -> None:
        from apps.notifications.models import NotificationReceipt

        self.service.assign(project=self.project, user=self.member)
        self.assertTrue(
            NotificationReceipt.objects.filter(
                user=self.member,
                event_kind='project_member_assigned',
            ).exists(),
        )


class ProjectMemberEndpointTests(APITestCase):
    def setUp(self) -> None:
        self.admin = _user('admin@forge.dev')
        self.owner = _user('owner@forge.dev')
        self.member = _user('member@forge.dev')
        self.org = _team_org(self.admin)
        _enroll(self.org, self.owner)
        _enroll(self.org, self.member)
        self.project = _org_project(self.owner, self.org)
        self.base = (
            f'/api/organizations/{self.org.pk}'
            f'/projects/{self.project.pk}/members/'
        )

    def test_should_let_org_admin_assign_member(self) -> None:
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            self.base, {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['user']['id'], self.member.pk)

    def test_should_block_non_manager_from_assigning(self) -> None:
        self.client.force_authenticate(self.member)
        response = self.client.post(
            self.base, {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_return_conflict_code_for_unenrolled_user(self) -> None:
        outsider = _user('outsider@example.com')
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            self.base, {'user_id': outsider.pk}, format='json',
        )
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'user_not_enrolled')

    def test_should_list_active_roster_for_admin(self) -> None:
        ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.base)
        emails = {row['user']['id'] for row in response.json()}
        self.assertEqual(emails, {self.owner.pk, self.member.pk})

    def test_should_let_org_admin_remove_member(self) -> None:
        membership = ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        self.client.force_authenticate(self.admin)
        response = self.client.delete(f'{self.base}{membership.pk}/')
        self.assertEqual(response.status_code, 204)
        membership.refresh_from_db()
        self.assertFalse(membership.is_active)

    def test_should_return_conflict_when_removing_owner(self) -> None:
        owner_membership = self.project.memberships.get(user=self.owner)
        self.client.force_authenticate(self.admin)
        response = self.client.delete(f'{self.base}{owner_membership.pk}/')
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'cannot_remove_owner')

    def _make_instructor(self, email: str) -> CustomUser:
        instructor = _user(email)
        OrganizationManager.objects.create(
            organization=self.org, user=instructor,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        return instructor

    def test_should_expose_roster_to_org_instructor(self) -> None:
        # Reading the roster is a member-insight view — instructors
        # (can_manage_members) can see it even without team-project
        # management rights.
        instructor = self._make_instructor('instructor@forge.dev')
        self.client.force_authenticate(instructor)
        response = self.client.get(self.base)
        self.assertEqual(response.status_code, 200)

    def test_should_block_instructor_from_assigning(self) -> None:
        # Assigning is team-project management — instructors cannot.
        instructor = self._make_instructor('instructor2@forge.dev')
        self.client.force_authenticate(instructor)
        response = self.client.post(
            self.base, {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_expose_roster_to_project_members(self) -> None:
        ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        self.client.force_authenticate(self.member)
        response = self.client.get(f'/api/projects/{self.project.pk}/members/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 2)


class OrgWorkspaceProjectListTests(APITestCase):
    def setUp(self) -> None:
        self.admin = _user('admin2@forge.dev')
        self.owner = _user('owner2@forge.dev')
        self.org = _team_org(self.admin)
        _enroll(self.org, self.owner)
        self.project = _org_project(self.owner, self.org)

    def test_should_list_workspace_projects_for_org_admin(self) -> None:
        self.client.force_authenticate(self.admin)
        response = self.client.get(
            f'/api/organizations/{self.org.pk}/projects/',
        )
        self.assertEqual(response.status_code, 200)
        ids = [row['id'] for row in response.json()['results']]
        self.assertIn(str(self.project.pk), ids)

    def test_should_block_non_manager_from_listing(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(
            f'/api/organizations/{self.org.pk}/projects/',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_retrieve_a_workspace_project_for_org_admin(self) -> None:
        self.client.force_authenticate(self.admin)
        response = self.client.get(
            f'/api/organizations/{self.org.pk}/projects/{self.project.pk}/',
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body['id'], str(self.project.pk))
        self.assertIn('developer_count', body)

    def test_should_404_retrieving_an_unknown_project(self) -> None:
        self.client.force_authenticate(self.admin)
        unknown = '00000000-0000-0000-0000-000000000000'
        response = self.client.get(
            f'/api/organizations/{self.org.pk}/projects/{unknown}/',
        )
        self.assertEqual(response.status_code, 404)


class OwnerManagedMemberEndpointTests(APITestCase):
    """The project owner's own management surface on /api/projects/."""

    def setUp(self) -> None:
        self.admin = _user('admin3@forge.dev')
        self.owner = _user('owner3@forge.dev')
        self.member = _user('member3@forge.dev')
        self.org = _team_org(self.admin)
        _enroll(self.org, self.owner)
        _enroll(self.org, self.member)
        self.project = _org_project(self.owner, self.org)
        self.base = f'/api/projects/{self.project.pk}/members/'

    def test_should_let_owner_assign_enrolled_member(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.post(
            self.base, {'user_id': self.member.pk}, format='json',
        )
        self.assertEqual(response.status_code, 201)

    def test_should_block_non_owner_member_from_assigning(self) -> None:
        ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        other = _user('other3@forge.dev')
        _enroll(self.org, other)
        self.client.force_authenticate(self.member)
        response = self.client.post(
            self.base, {'user_id': other.pk}, format='json',
        )
        self.assertEqual(response.status_code, 403)

    def test_should_list_candidates_for_owner(self) -> None:
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'{self.base}candidates/')
        self.assertEqual(response.status_code, 200)
        emails = {row['email'] for row in response.json()}
        self.assertIn(self.member.email, emails)
        self.assertNotIn(self.owner.email, emails)

    def test_should_exclude_assigned_members_from_candidates(self) -> None:
        ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        self.client.force_authenticate(self.owner)
        response = self.client.get(f'{self.base}candidates/')
        emails = {row['email'] for row in response.json()}
        self.assertNotIn(self.member.email, emails)

    def test_should_let_owner_remove_member(self) -> None:
        membership = ProjectMembershipService().assign(
            project=self.project, user=self.member,
        )
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'{self.base}{membership.pk}/')
        self.assertEqual(response.status_code, 204)
        membership.refresh_from_db()
        self.assertFalse(membership.is_active)

    def test_should_conflict_when_owner_removes_self(self) -> None:
        owner_membership = self.project.memberships.get(user=self.owner)
        self.client.force_authenticate(self.owner)
        response = self.client.delete(f'{self.base}{owner_membership.pk}/')
        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'cannot_remove_owner')


class AssignAfterTrialEndsTests(APITestCase):
    """A team whose trial has ended keeps working with the people it has:
    anyone already in it can still be put on a project."""

    def test_should_put_a_workspace_member_on_a_project_after_the_trial_ends(self) -> None:
        team = make_workspace(OrganizationKind.TEAM)
        owner = team.created_by
        member = _user('member@forge.dev')
        _enroll(team, member)
        project = _org_project(owner, team)
        Subscription.objects.filter(organization=team).update(status=SubscriptionStatus.EXPIRED)
        self.client.force_authenticate(owner)

        response = self.client.post(f'/api/projects/{project.pk}/members/', {'user_id': member.pk}, format='json')

        self.assertEqual(response.status_code, 201)
