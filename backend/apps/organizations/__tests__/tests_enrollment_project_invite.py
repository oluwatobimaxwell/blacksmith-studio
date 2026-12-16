"""An invite that names projects seats its accepter on each of them."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)

from apps.organizations.enums import EnrollmentStatus
from apps.organizations.models import Enrollment, InvitedProject
from apps.organizations.services import EnrollmentService
from apps.organizations.__tests__.factories import make_academy, make_enrollment, make_user


def _make_project(owner, org, name='Atlas'):
    return Project.objects.create(
        user=owner, organization=org, name=name,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )


class InviteWithProjectTargetViewTests(APITestCase):
    """The existing invite endpoint, with the one new field."""

    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.dev')
        self.org = make_academy(owner=self.owner, slug='academy-a')
        self.project = _make_project(self.owner, self.org)
        self.client.force_authenticate(self.owner)

    def _invite(self, email='new@person.dev', **body):
        return self.client.post(
            f'/api/organizations/{self.org.id}/enrollments/invite/',
            data={'email': email, **body},
            format='json',
        )

    def test_should_attach_the_project_to_the_invite(self) -> None:
        response = self._invite(project_id=str(self.project.id))

        self.assertEqual(response.status_code, 201)
        self.assertEqual(
            response.json()['invited_to_project_name'], 'Atlas',
        )

    def test_should_refuse_a_project_outside_the_org(self) -> None:
        stranger = make_user(email='stranger@elsewhere.dev')
        other_org = make_academy(owner=stranger, slug='academy-x')
        foreign = _make_project(stranger, other_org)

        response = self._invite(project_id=str(foreign.id))

        self.assertEqual(response.status_code, 400)

    def test_should_stay_a_plain_workspace_invite_without_one(self) -> None:
        response = self._invite()

        self.assertEqual(response.status_code, 201)
        self.assertIsNone(response.json()['invited_to_project'])

    def test_should_let_whoever_manages_the_project_invite_to_it(self) -> None:
        """`can_manage_project`, not workspace member-management: a
        project owner who is no org manager can invite to their own
        project — but not to the workspace at large."""
        builder = make_user(email='builder@academy.dev')
        make_enrollment(self.org, user=builder)
        theirs = _make_project(builder, self.org, name='Bolt')
        self.client.force_authenticate(builder)

        targeted = self._invite(project_id=str(theirs.id))
        plain = self._invite(email='someone@else.dev')

        self.assertEqual(targeted.status_code, 201)
        self.assertEqual(plain.status_code, 403)

    def test_should_resend_not_recreate_a_standing_invite(self) -> None:
        first = self._invite()
        token_before = Enrollment.objects.get(
            invited_email='new@person.dev',
        ).invite_token

        again = self._invite(email='New@Person.DEV')

        self.assertEqual(first.status_code, 201)
        self.assertEqual(again.status_code, 201)
        rows = Enrollment.objects.filter(invited_email__iexact='new@person.dev')
        self.assertEqual(rows.count(), 1)
        self.assertNotEqual(rows.get().invite_token, token_before)

    def test_should_add_the_project_to_a_standing_invite(self) -> None:
        other = _make_project(self.owner, self.org, name='Bolt')
        self._invite(project_id=str(other.id))

        again = self._invite(project_id=str(self.project.id))

        self.assertEqual(again.status_code, 201)
        row = Enrollment.objects.get(invited_email__iexact='new@person.dev')
        self.assertEqual(
            set(InvitedProject.objects.filter(enrollment=row).values_list('project_id', flat=True)),
            {other.id, self.project.id},
        )

    def test_should_refuse_to_reinvite_an_active_member(self) -> None:
        member = make_user(email='member@academy.dev')
        make_enrollment(self.org, user=member)

        response = self._invite(email='member@academy.dev')

        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'already_enrolled')

    def test_should_seat_an_active_member_when_a_project_is_named(self) -> None:
        from apps.projects.models import ProjectMembership

        member = make_user(email='member@academy.dev')
        make_enrollment(self.org, user=member)

        response = self._invite(
            email='Member@Academy.dev', project_id=str(self.project.id),
        )

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.json()['status'], 'active')
        self.assertTrue(
            ProjectMembership.objects.active().filter(
                project=self.project, user=member,
            ).exists(),
        )
        # No invite email row was created for it.
        self.assertFalse(
            Enrollment.objects.filter(
                invited_email__iexact='member@academy.dev',
            ).exists(),
        )

    def test_should_say_already_member_the_second_time(self) -> None:
        member = make_user(email='member@academy.dev')
        make_enrollment(self.org, user=member)
        ProjectMembership = __import__(
            'apps.projects.models', fromlist=['ProjectMembership'],
        ).ProjectMembership
        ProjectMembership.objects.create(project=self.project, user=member)

        response = self._invite(
            email='member@academy.dev', project_id=str(self.project.id),
        )

        self.assertEqual(response.status_code, 409)
        self.assertEqual(response.json()['code'], 'already_member')

    def test_should_refuse_a_project_the_caller_does_not_manage(self) -> None:
        bystander = make_user(email='bystander@academy.dev')
        make_enrollment(self.org, user=bystander)
        self.client.force_authenticate(bystander)

        response = self._invite(project_id=str(self.project.id))

        self.assertEqual(response.status_code, 403)


class AcceptProjectTargetedInviteTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.dev')
        self.org = make_academy(owner=self.owner, slug='academy-b')
        self.project = _make_project(self.owner, self.org)
        self.invitee = make_user(email='new@person.dev')

    def _invite(self):
        return EnrollmentService().enroll(
            self.org, email='new@person.dev',
            invited_by=self.owner, project=self.project,
        )

    def test_should_land_the_accepter_on_the_project(self) -> None:
        invite = self._invite()

        enrollment = EnrollmentService().accept(invite.invite_token, self.invitee)

        self.assertEqual(enrollment.status, EnrollmentStatus.ACTIVE)
        self.assertTrue(
            ProjectMembership.objects.active().filter(
                project=self.project, user=self.invitee,
            ).exists(),
        )

    def test_should_land_them_even_when_already_on_the_workspace(self) -> None:
        """The fold path returns a different enrollment row; the
        project must ride the invite, not the returned row. The invite
        predates the membership — sent while they were still outside,
        accepted after they joined some other way."""
        invite = self._invite()
        make_enrollment(self.org, user=self.invitee)

        enrollment = EnrollmentService().accept(invite.invite_token, self.invitee)

        self.assertNotEqual(enrollment.pk, invite.pk)
        self.assertTrue(
            ProjectMembership.objects.active().filter(
                project=self.project, user=self.invitee,
            ).exists(),
        )
        invite.refresh_from_db()
        self.assertEqual(invite.status, EnrollmentStatus.REMOVED)

    def test_should_survive_the_project_going_away(self) -> None:
        """The project's seat on the invite goes with it, leaving a plain workspace invite."""
        invite = self._invite()
        self.project.delete()

        enrollment = EnrollmentService().accept(invite.invite_token, self.invitee)

        self.assertEqual(enrollment.status, EnrollmentStatus.ACTIVE)

    def test_should_not_seat_twice_when_already_a_member(self) -> None:
        invite = self._invite()
        make_enrollment(self.org, user=self.invitee)
        ProjectMembership.objects.create(project=self.project, user=self.invitee)

        EnrollmentService().accept(invite.invite_token, self.invitee)

        self.assertEqual(
            ProjectMembership.objects.active().filter(
                project=self.project, user=self.invitee,
            ).count(),
            1,
        )


class InviteProjectsTests(APITestCase):
    """A pending invitee's projects, from their member view: listed, added to and taken away, all joined on accepting."""

    def setUp(self) -> None:
        self.owner = make_user(email='owner@academy.dev')
        self.org = make_academy(owner=self.owner, slug='academy-c')
        self.atlas = _make_project(self.owner, self.org)
        self.bolt = _make_project(self.owner, self.org, name='Bolt')
        self.invite = EnrollmentService().enroll(self.org, email='new@person.dev', invited_by=self.owner)
        self.url = f'/api/organizations/{self.org.id}/enrollments/{self.invite.id}/projects/'
        self.client.force_authenticate(self.owner)

    def _add(self, project):
        return self.client.post(self.url, {'project_id': str(project.id)}, format='json')

    def test_should_list_each_project_added_to_the_invite(self) -> None:
        self.assertEqual(self._add(self.atlas).status_code, 201)
        self._add(self.bolt)
        self._add(self.atlas)

        rows = self.client.get(self.url).json()

        self.assertEqual([(row['project_name'], row['is_invited']) for row in rows], [('Atlas', True), ('Bolt', True)])

    def test_should_take_a_project_off_the_invite(self) -> None:
        self._add(self.atlas)
        self._add(self.bolt)

        response = self.client.delete(f'{self.url}{self.atlas.id}/')

        self.assertEqual(response.status_code, 204)
        self.assertEqual([row['project_name'] for row in self.client.get(self.url).json()], ['Bolt'])

    def test_should_seat_the_accepter_on_every_project_of_the_invite(self) -> None:
        self._add(self.atlas)
        self._add(self.bolt)
        invitee = make_user(email='new@person.dev')

        EnrollmentService().accept(self.invite.invite_token, invitee)

        self.assertEqual(
            set(ProjectMembership.objects.active().filter(user=invitee).values_list('project_id', flat=True)),
            {self.atlas.id, self.bolt.id},
        )

    def test_should_refuse_a_project_outside_the_workspace(self) -> None:
        stranger = make_user(email='stranger@elsewhere.dev')
        foreign = _make_project(stranger, make_academy(owner=stranger, slug='academy-y'))

        self.assertEqual(self._add(foreign).status_code, 404)

    def test_should_refuse_once_the_invite_is_accepted(self) -> None:
        EnrollmentService().accept(self.invite.invite_token, make_user(email='new@person.dev'))

        response = self._add(self.atlas)

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.json()['code'], 'invite_not_pending')

    def test_should_let_only_those_who_manage_members_change_it(self) -> None:
        bystander = make_user(email='bystander@academy.dev')
        make_enrollment(self.org, user=bystander)
        self.client.force_authenticate(bystander)

        self.assertEqual(self._add(self.atlas).status_code, 403)
