"""A team's people: everyone a member, and Owner, Admin and Billing a role on top, kept in step by `TeamRoles`."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIClient

from apps.organizations.enums import EnrollmentStatus, ManagerRole, ManagerStatus, OrganizationKind, TeamRole
from apps.organizations.exceptions import TeamRoleRefused
from apps.organizations.models import Enrollment, OrganizationManager
from apps.organizations.services import EnrollmentService, OrganizationService, TeamRoles
from apps.organizations.__tests__.factories import make_user


class TeamRolesTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@forge.dev')
        self.team = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )
        self.roles = TeamRoles()

    def join(self, email: str, role: str = '', by=None) -> Enrollment:
        invite = EnrollmentService().enroll(self.team, email=email, invited_by=by or self.owner, role=role)
        return EnrollmentService().accept(invite.invite_token, make_user(email))

    def test_should_make_the_owner_a_member_too(self) -> None:
        self.assertTrue(Enrollment.objects.filter(organization=self.team, user=self.owner, status=EnrollmentStatus.ACTIVE).exists())
        self.assertEqual(self.roles.role_of(self.team, self.owner), TeamRole.OWNER)

    def test_should_give_the_role_an_invite_carries_when_it_is_accepted(self) -> None:
        member = self.join('ada@forge.dev', role=TeamRole.ADMIN)

        self.assertEqual(member.status, EnrollmentStatus.ACTIVE)
        self.assertEqual(self.roles.role_of(self.team, member.user), TeamRole.ADMIN)

    def test_should_change_a_role_and_take_it_away(self) -> None:
        member = self.join('ada@forge.dev')

        self.roles.change(member=member, role=TeamRole.BILLING, actor=self.owner)
        self.assertEqual(self.roles.role_of(self.team, member.user), TeamRole.BILLING)
        self.roles.change(member=member, role=TeamRole.MEMBER, actor=self.owner)
        self.assertEqual(self.roles.role_of(self.team, member.user), TeamRole.MEMBER)
        self.assertEqual(OrganizationManager.objects.get(organization=self.team, user=member.user).status, ManagerStatus.REMOVED)

    def test_should_leave_admins_to_the_owner(self) -> None:
        admin = self.join('ada@forge.dev', role=TeamRole.ADMIN)
        member = self.join('grace@forge.dev')

        with self.assertRaises(TeamRoleRefused):
            self.roles.change(member=member, role=TeamRole.ADMIN, actor=admin.user)
        with self.assertRaises(TeamRoleRefused):
            EnrollmentService().enroll(self.team, email='new@forge.dev', invited_by=admin.user, role=TeamRole.ADMIN)
        self.roles.change(member=member, role=TeamRole.BILLING, actor=admin.user)
        self.assertEqual(self.roles.role_of(self.team, member.user), TeamRole.BILLING)

    def test_should_never_change_or_remove_the_owner(self) -> None:
        owner = Enrollment.objects.get(organization=self.team, user=self.owner)

        with self.assertRaises(TeamRoleRefused):
            self.roles.change(member=owner, role=TeamRole.MEMBER, actor=self.owner)
        with self.assertRaises(TeamRoleRefused):
            EnrollmentService().revoke(owner)
        self.assertEqual(self.roles.role_of(self.team, self.owner), TeamRole.OWNER)

    def test_should_take_the_role_away_with_them_when_they_leave(self) -> None:
        member = self.join('ada@forge.dev', role=TeamRole.BILLING)

        EnrollmentService().revoke(member)

        self.assertEqual(self.roles.role_of(self.team, member.user), TeamRole.MEMBER)

    def test_should_keep_a_pending_invites_role_until_it_is_accepted(self) -> None:
        invite = EnrollmentService().enroll(self.team, email='ada@forge.dev', invited_by=self.owner)

        self.roles.change(member=invite, role=TeamRole.BILLING, actor=self.owner)

        invite.refresh_from_db()
        self.assertEqual(invite.invited_role, TeamRole.BILLING)

    def test_should_keep_these_roles_to_team_workspaces(self) -> None:
        school = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.SCHOOL, name='Lagos Code', billing_email='b@x.dev',
        )

        with self.assertRaises(TeamRoleRefused):
            EnrollmentService().enroll(school, email='ada@forge.dev', invited_by=self.owner, role=TeamRole.BILLING)


class MemberRoleEndpointTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user('owner@forge.dev')
        self.team = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )
        self.client = APIClient()
        self.client.force_authenticate(self.owner)

    def test_should_invite_with_a_role_and_list_everyone_with_theirs(self) -> None:
        answer = self.client.post(
            f'/api/organizations/{self.team.pk}/enrollments/invite/', {'email': 'ada@forge.dev', 'role': 'billing'}, format='json',
        )
        listed = self.client.get(f'/api/organizations/{self.team.pk}/enrollments/')

        self.assertEqual(answer.status_code, 201, answer.content)
        self.assertEqual(answer.json()['role'], 'billing')
        self.assertEqual(sorted(row['role'] for row in listed.json()), ['billing', 'owner'])

    def test_should_change_a_role_and_say_why_not(self) -> None:
        invite = EnrollmentService().enroll(self.team, email='ada@forge.dev', invited_by=self.owner)
        member = EnrollmentService().accept(invite.invite_token, make_user('ada@forge.dev'))
        owner = Enrollment.objects.get(organization=self.team, user=self.owner)

        changed = self.client.post(f'/api/organizations/{self.team.pk}/members/{member.pk}/role/', {'role': 'admin'}, format='json')
        refused = self.client.post(f'/api/organizations/{self.team.pk}/members/{owner.pk}/role/', {'role': 'member'}, format='json')

        self.assertEqual((changed.status_code, changed.json()['role']), (200, 'admin'))
        self.assertEqual(refused.status_code, 400)
        self.assertIn("owner's role", refused.json()['detail'])

    def test_should_refuse_a_member_changing_roles(self) -> None:
        invite = EnrollmentService().enroll(self.team, email='ada@forge.dev', invited_by=self.owner)
        member = EnrollmentService().accept(invite.invite_token, make_user('ada@forge.dev'))
        self.client.force_authenticate(member.user)

        answer = self.client.post(f'/api/organizations/{self.team.pk}/members/{member.pk}/role/', {'role': 'admin'}, format='json')

        self.assertEqual(answer.status_code, 403)
        self.assertEqual(OrganizationManager.objects.filter(organization=self.team, role=ManagerRole.ADMIN).count(), 0)


class ManagerApiOnTeamTests(TestCase):
    """A team's roles go through `TeamRoles` alone: the managers API refuses a team."""

    def setUp(self) -> None:
        self.owner = make_user('owner@forge.dev')
        self.team = OrganizationService().create_workspace(
            owner=self.owner, kind=OrganizationKind.TEAM, name='Forge', billing_email='pay@forge.dev',
        )

    def test_should_refuse_inviting_a_manager_to_a_team(self) -> None:
        from apps.organizations.services import ManagerInvitationService

        with self.assertRaises(TeamRoleRefused):
            ManagerInvitationService().invite(self.team, email='ada@forge.dev', role=ManagerRole.ADMIN, invited_by=self.owner)

    def test_should_enrol_someone_accepting_an_older_manager_invite(self) -> None:
        from apps.organizations.services import ManagerInvitationService

        pending = OrganizationManager.objects.create(
            organization=self.team, invited_email='ada@forge.dev', role=ManagerRole.ADMIN,
            status=ManagerStatus.INVITED, invite_token='old-token',
        )
        ada = make_user('ada@forge.dev')

        ManagerInvitationService().accept(pending.invite_token, ada)

        self.assertTrue(Enrollment.objects.filter(organization=self.team, user=ada, status=EnrollmentStatus.ACTIVE).exists())
        self.assertEqual(TeamRoles().role_of(self.team, ada), TeamRole.ADMIN)
