"""A project takes its training identity from the person creating it.

Archetype and focus used to be asked again in every create wizard.
They live on the account now, and the project stamps a copy so past
work keeps reading as it was made.
"""

from __future__ import annotations

from rest_framework import status
from rest_framework.test import APITestCase

from apps.projects.models import (
    DEFAULT_ARCHETYPE,
    Archetype,
    Project,
    ProjectMembership,
    SetupPath,
    Specialization,
)
from apps.projects.services import ProjectIdentityService
from apps.users.models import CustomUser


class ProjectCreateIdentityTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
            first_name='Tobi',
            archetype=Archetype.CRAFT_SENIOR,
            specialization=Specialization.BACKEND,
        )
        self.client.force_authenticate(self.user)

    def test_should_inherit_the_accounts_identity_when_none_is_sent(
        self,
    ) -> None:
        response = self.client.post(
            '/api/projects/',
            {'name': 'Harbour', 'setup_path': SetupPath.NEW},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        project = Project.objects.get(pk=response.data['id'])
        self.assertEqual(project.archetype, Archetype.CRAFT_SENIOR)
        self.assertEqual(project.specialization, Specialization.BACKEND)
        self.assertEqual(project.level, 1)

    def test_should_stamp_the_owners_membership_with_the_same_identity(
        self,
    ) -> None:
        response = self.client.post(
            '/api/projects/',
            {'name': 'Harbour', 'setup_path': SetupPath.NEW},
            format='json',
        )

        membership = ProjectMembership.objects.get(
            project_id=response.data['id'], user=self.user,
        )
        self.assertEqual(membership.archetype, Archetype.CRAFT_SENIOR)
        self.assertEqual(membership.specialization, Specialization.BACKEND)

    def test_should_let_an_explicit_identity_win(self) -> None:
        # Invites and integrations name the identity themselves; the
        # account default is a fallback, not an override.
        response = self.client.post(
            '/api/projects/',
            {
                'name': 'Harbour',
                'setup_path': SetupPath.NEW,
                'archetype': Archetype.BIG_TECH_SENIOR,
                'specialization': Specialization.FRONTEND,
            },
            format='json',
        )

        project = Project.objects.get(pk=response.data['id'])
        self.assertEqual(project.archetype, Archetype.BIG_TECH_SENIOR)
        self.assertEqual(project.specialization, Specialization.FRONTEND)

    def test_should_not_charge_the_plan_for_a_project_it_refused(self) -> None:
        # The view consumes the workspace's project quota before it
        # saves, so a rejection raised any later than `validate` bills
        # someone for a project that was never created.
        from apps.billing.enums import UsageMetric
        from apps.billing.models import UsageCounter

        blank = CustomUser.objects.create_user(
            email='blank@example.com', password='hunter22',
        )
        self.client.force_authenticate(blank)

        self.client.post(
            '/api/projects/',
            {'name': 'Harbour', 'setup_path': SetupPath.NEW},
            format='json',
        )

        self.assertFalse(
            UsageCounter.objects.filter(metric=UsageMetric.PROJECTS)
            .exclude(count=0)
            .exists(),
        )

    def test_should_refuse_when_the_account_has_not_answered_yet(self) -> None:
        # Better a clear 400 than a project silently stamped with a
        # default nobody picked: every agent prompt reads this.
        blank = CustomUser.objects.create_user(
            email='blank@example.com', password='hunter22',
        )
        self.client.force_authenticate(blank)

        response = self.client.post(
            '/api/projects/',
            {'name': 'Harbour', 'setup_path': SetupPath.NEW},
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('archetype', response.data)

    def test_should_leave_earlier_projects_alone_when_the_account_changes(
        self,
    ) -> None:
        # The copy is the whole point: switching focus shapes the next
        # project and rewrites none of the finished ones.
        first = self.client.post(
            '/api/projects/',
            {'name': 'First', 'setup_path': SetupPath.NEW},
            format='json',
        )

        self.user.specialization = Specialization.FRONTEND
        self.user.save(update_fields=['specialization'])

        self.assertEqual(
            Project.objects.get(pk=first.data['id']).specialization,
            Specialization.BACKEND,
        )
        # …and what the next one would take.
        self.assertEqual(
            ProjectIdentityService().defaults_for(self.user)['specialization'],
            Specialization.FRONTEND,
        )


class ProfileIdentityTests(APITestCase):
    """The account answers once, through the profile it already has."""

    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='apprentice@example.com', password='hunter22',
            first_name='Tobi',
        )
        self.client.force_authenticate(self.user)

    def test_should_start_blank_so_the_app_knows_to_ask(self) -> None:
        response = self.client.get('/api/auth/me/')

        self.assertEqual(response.data['archetype'], '')
        self.assertEqual(response.data['specialization'], '')

    def test_should_save_the_answer(self) -> None:
        response = self.client.patch(
            '/api/auth/me/',
            {
                'archetype': Archetype.STARTUP_SENIOR,
                'specialization': Specialization.FULLSTACK,
            },
            format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.archetype, Archetype.STARTUP_SENIOR)
        self.assertEqual(self.user.specialization, Specialization.FULLSTACK)

    def test_should_reject_a_value_outside_the_vocabulary(self) -> None:
        response = self.client.patch(
            '/api/auth/me/', {'archetype': 'rockstar-ninja'}, format='json',
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)


class ProjectIdentityServiceTests(APITestCase):
    def test_should_report_a_blank_account_as_blank(self) -> None:
        # The caller decides what to do about it; the service does not
        # invent an identity nobody chose.
        user = CustomUser.objects.create_user(
            email='blank@example.com', password='hunter22',
        )

        self.assertEqual(
            ProjectIdentityService().defaults_for(user),
            {'archetype': '', 'specialization': ''},
        )


class JoinCeremonyIdentityTests(APITestCase):
    """The other place the same two questions get asked."""

    def setUp(self) -> None:
        self.owner = CustomUser.objects.create_user(
            email='owner@example.com', password='hunter22',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
        )
        self.project = Project.objects.create(
            user=self.owner, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.member = CustomUser.objects.create_user(
            email='member@example.com', password='hunter22',
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        self.url = f'/api/projects/{self.project.pk}/membership/setup/'

    def test_should_answer_from_the_account_when_it_already_knows(
        self,
    ) -> None:
        self.member.archetype = Archetype.CRAFT_SENIOR
        self.member.specialization = Specialization.BACKEND
        self.member.save(update_fields=['archetype', 'specialization'])
        self.client.force_authenticate(self.member)

        response = self.client.post(self.url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        membership = ProjectMembership.objects.get(
            project=self.project, user=self.member,
        )
        self.assertEqual(membership.archetype, Archetype.CRAFT_SENIOR)
        self.assertEqual(membership.specialization, Specialization.BACKEND)

    def test_should_let_someone_new_join_with_only_a_focus(self) -> None:
        # The entrance asks for focus alone. With no archetype of their
        # own, the member takes the default, and their account is not
        # told it was their answer.
        self.project.archetype = Archetype.CRAFT_SENIOR
        self.project.save(update_fields=['archetype'])
        self.client.force_authenticate(self.member)

        response = self.client.post(self.url, {'specialization': Specialization.BACKEND}, format='json')

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        membership = ProjectMembership.objects.get(project=self.project, user=self.member)
        self.assertEqual((membership.archetype, membership.specialization), (DEFAULT_ARCHETYPE, Specialization.BACKEND))
        self.member.refresh_from_db()
        self.assertEqual((self.member.archetype, self.member.specialization), ('', Specialization.BACKEND))

    def test_should_still_ask_for_a_focus(self) -> None:
        self.client.force_authenticate(self.member)

        response = self.client.post(self.url, {}, format='json')

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn('specialization', response.json())
        self.assertNotIn('archetype', response.json())

    def test_should_remember_a_first_answer_on_the_account(self) -> None:
        # Someone whose first act is joining another person's project
        # has answered these questions. Asking again when they start
        # their own would be asking twice.
        self.client.force_authenticate(self.member)

        self.client.post(
            self.url,
            {
                'archetype': Archetype.BIG_TECH_SENIOR,
                'specialization': Specialization.FRONTEND,
            },
            format='json',
        )

        self.member.refresh_from_db()
        self.assertEqual(self.member.archetype, Archetype.BIG_TECH_SENIOR)
        self.assertEqual(self.member.specialization, Specialization.FRONTEND)

    def test_should_not_rewrite_an_identity_they_already_hold(self) -> None:
        # Joining on someone else's terms does not change who you are
        # training to become.
        self.member.archetype = Archetype.CRAFT_SENIOR
        self.member.specialization = Specialization.BACKEND
        self.member.save(update_fields=['archetype', 'specialization'])
        self.client.force_authenticate(self.member)

        self.client.post(
            self.url,
            {
                'archetype': Archetype.BIG_TECH_SENIOR,
                'specialization': Specialization.FRONTEND,
            },
            format='json',
        )

        self.member.refresh_from_db()
        self.assertEqual(self.member.archetype, Archetype.CRAFT_SENIOR)
