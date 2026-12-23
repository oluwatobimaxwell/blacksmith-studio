"""What a project's mode is, who may move it, and what derives from it.

Moving it is project management, so it rides `PATCH /projects/<id>/`
on the same `can_manage_project` gate as rename, repo, and archive —
project owner, or an org owner / admin. No capability of its own: a
second gate for one field is a second thing to keep in step with the
first.
"""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import OrganizationManager
from apps.organizations.services import OrganizationService
from apps.projects.models.enums.delivery_mode import DeliveryMode
from apps.projects.models import (
    Archetype,
    Project,
    ProjectMembership,
    ProjectMode,
    QaPerformer,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='U',
    )


def _project(user: CustomUser, **overrides) -> Project:
    overrides.setdefault('name', 'Atlas')
    return Project.objects.create(
        user=user,
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        **overrides,
    )


class ProjectModeDefaultTests(TestCase):
    def test_should_default_to_apprenticeship(self) -> None:
        # Teaching is the point of the product rather than an add-on,
        # and a mode nobody switches into is a mode that does not
        # exist.
        project = _project(_user('owner@example.com'))

        self.assertEqual(project.mode, ProjectMode.APPRENTICESHIP)
        self.assertTrue(project.is_apprenticeship)

    def test_should_answer_the_teaching_question_from_the_mode(self) -> None:
        # `is_apprenticeship` is what the walkthrough gates read, so
        # this is the derivation the rest of the product hangs off.
        owner = _user('owner@example.com')

        apprenticeship = _project(owner)
        professional = _project(
            owner, name='Ledger', mode=ProjectMode.PROFESSIONAL,
        )

        self.assertTrue(apprenticeship.is_apprenticeship)
        self.assertFalse(professional.is_apprenticeship)


class ProjectModeViewTests(APITestCase):
    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        self.url = f'/api/projects/{self.project.pk}/'

    def _as_org_manager(self, email: str, role: str) -> CustomUser:
        founder = _user('founder@example.com')
        team_org = OrganizationService().create_academy(
            name='Acme', owner=founder, billing_email='b@x.io',
        )
        self.project.organization = team_org
        self.project.save(update_fields=['organization', 'updated_at'])

        manager = _user(email)
        OrganizationManager.objects.create(
            organization=team_org, user=manager,
            role=role, status=ManagerStatus.ACTIVE,
        )
        # The viewset scopes to projects the caller can reach, so any
        # actor needs a roster row before the gate is even consulted.
        ProjectMembership.objects.create(project=self.project, user=manager)
        return manager

    def _patch(self, mode: str):
        return self.client.patch(self.url, {'mode': mode}, format='json')

    def test_should_let_the_project_owner_move_it(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self._patch(ProjectMode.PROFESSIONAL)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.project.mode, ProjectMode.PROFESSIONAL)

    def test_should_block_an_ordinary_member(self) -> None:
        self.client.force_authenticate(self.member)

        response = self._patch(ProjectMode.PROFESSIONAL)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 403)
        # Unchanged from the default — their request did nothing.
        self.assertTrue(self.project.is_apprenticeship)

    def test_should_block_an_org_instructor(self) -> None:
        # The one seat worth spelling out here. Instructors could flip
        # the walkthrough while it had a capability of its own; folding
        # it into project management took that away, and this pins the
        # loss so it stays a decision rather than a surprise.
        #
        # Every other seat is left to the capability matrix in
        # `utils/__tests__/tests_project_capabilities.py`, which owns
        # the allowlist. Re-proving its rows over HTTP would be the
        # same table, read twice, at the slowest layer.
        instructor = self._as_org_manager(
            'instructor@example.com', ManagerRole.INSTRUCTOR,
        )
        self.client.force_authenticate(instructor)

        response = self._patch(ProjectMode.PROFESSIONAL)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 403)
        self.assertTrue(self.project.is_apprenticeship)

    def test_should_move_it_back_to_apprenticeship(self) -> None:
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.save(update_fields=['mode'])
        self.client.force_authenticate(self.owner)

        response = self._patch(ProjectMode.APPRENTICESHIP)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.project.is_apprenticeship)

    def test_should_report_the_new_mode_back(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self._patch(ProjectMode.PROFESSIONAL)

        self.assertEqual(response.data['mode'], ProjectMode.PROFESSIONAL)

    def test_should_refuse_a_mode_it_does_not_have(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self._patch('sabbatical')

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 400)
        self.assertTrue(self.project.is_apprenticeship)

    def test_should_leave_the_mode_alone_when_the_patch_omits_it(self) -> None:
        self.project.mode = ProjectMode.PROFESSIONAL
        self.project.save(update_fields=['mode'])
        self.client.force_authenticate(self.owner)

        response = self.client.patch(
            self.url, {'name': 'Ledger'}, format='json',
        )

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(self.project.name, 'Ledger')
        self.assertEqual(self.project.mode, ProjectMode.PROFESSIONAL)



class AiTeammatesEnabledTests(APITestCase):
    """Whether agents may be put on tickets here at all.

    A second switch rather than something professional mode implies:
    the mode says what a project is for, this says whether the team
    has decided to let an agent write into their repository.
    """

    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner, mode=ProjectMode.PROFESSIONAL)
        ProjectMembership.objects.create(
            project=self.project, user=self.member,
        )
        self.url = f'/api/projects/{self.project.pk}/'

    def _patch(self, value: bool):
        return self.client.patch(
            self.url, {'ai_teammates_enabled': value}, format='json',
        )

    def test_should_default_to_off(self) -> None:
        # Letting an agent write into somebody's repository is opt-in.
        self.assertFalse(self.project.ai_teammates_enabled)

    def test_should_not_be_implied_by_professional_mode(self) -> None:
        # The pin on the whole point of the second switch, on a project in sprints.
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])

        self.assertTrue(self.project.is_professional)
        self.assertFalse(self.project.allows_ai_teammates)

    def test_should_always_allow_them_on_flow(self) -> None:
        # Flow's Build stage is an agent writing the ticket, so the switch does not apply there.
        self.project.delivery_mode = DeliveryMode.FLOW
        self.project.ai_teammates_enabled = False
        self.project.save(update_fields=['delivery_mode', 'ai_teammates_enabled'])

        self.assertTrue(self.project.allows_ai_teammates)

    def test_should_allow_them_once_both_are_answered(self) -> None:
        self.project.ai_teammates_enabled = True
        self.project.save(update_fields=['ai_teammates_enabled'])

        self.assertTrue(self.project.allows_ai_teammates)

    def test_should_refuse_them_on_an_apprenticeship_however_set(self) -> None:
        # The switch alone is not enough: an apprenticeship exists so
        # the apprentice writes the code.
        self.project.mode = ProjectMode.APPRENTICESHIP
        self.project.ai_teammates_enabled = True
        self.project.save(update_fields=['mode', 'ai_teammates_enabled'])

        self.assertFalse(self.project.allows_ai_teammates)

    def test_should_let_the_project_owner_turn_them_on(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self._patch(True)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(self.project.ai_teammates_enabled)
        self.assertTrue(response.data['allows_ai_teammates'])

    def test_should_block_an_ordinary_member(self) -> None:
        self.client.force_authenticate(self.member)

        response = self._patch(True)

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 403)
        self.assertFalse(self.project.ai_teammates_enabled)


class ProjectModeCreateTests(APITestCase):
    """A project's purpose is known when somebody creates it.

    Asking them to create an apprenticeship and immediately convert it
    would put every new professional project through a moment of being
    the wrong thing.
    """

    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.client.force_authenticate(self.owner)

    def _create(self, **extra):
        return self.client.post('/api/projects/', {
            'name': 'Atlas',
            'archetype': Archetype.STARTUP_SENIOR,
            'specialization': Specialization.FULLSTACK,
            'setup_path': SetupPath.NEW,
            **extra,
        }, format='json')

    def test_should_accept_a_mode_at_creation(self) -> None:
        response = self._create(mode=ProjectMode.PROFESSIONAL)

        self.assertEqual(response.status_code, 201)
        project = Project.objects.get(pk=response.data['id'])
        self.assertEqual(project.mode, ProjectMode.PROFESSIONAL)

    def test_should_not_require_one(self) -> None:
        response = self._create()

        self.assertEqual(response.status_code, 201)
        project = Project.objects.get(pk=response.data['id'])
        self.assertTrue(project.is_apprenticeship)


class QaSettingsTests(APITestCase):
    """QA on a teammate's ticket, and who runs the test cases. Project
    management, on the same `PATCH` and the same gate as the rest."""

    def setUp(self) -> None:
        self.owner = _user('owner@example.com')
        self.member = _user('member@example.com')
        self.project = _project(self.owner, mode=ProjectMode.PROFESSIONAL)
        ProjectMembership.objects.create(project=self.project, user=self.member)
        self.url = f'/api/projects/{self.project.pk}/'

    def test_should_start_off_with_the_owner_as_its_tester(self) -> None:
        project = _project(self.owner, name='Ledger')

        self.assertFalse(project.qa_enabled)
        self.assertEqual(project.qa_performed_by, QaPerformer.OWNER)

    def test_should_let_the_project_owner_turn_it_on(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self.client.patch(self.url, {'qa_enabled': True}, format='json')

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.data['qa_enabled'])
        self.assertTrue(self.project.qa_enabled)

    def test_should_block_an_ordinary_member(self) -> None:
        self.client.force_authenticate(self.member)

        response = self.client.patch(self.url, {'qa_enabled': True}, format='json')

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 403)
        self.assertFalse(self.project.qa_enabled)

    def test_should_refuse_ai_testers_until_they_exist(self) -> None:
        self.client.force_authenticate(self.owner)

        response = self.client.patch(self.url, {'qa_performed_by': QaPerformer.AI}, format='json')

        self.project.refresh_from_db()
        self.assertEqual(response.status_code, 400)
        self.assertEqual(self.project.qa_performed_by, QaPerformer.OWNER)
