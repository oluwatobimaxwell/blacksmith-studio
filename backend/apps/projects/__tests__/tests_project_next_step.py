"""`ProjectNextStep`: one stage per project, per person."""

from __future__ import annotations

from datetime import date

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.models import (
    Conversation,
    ConversationKind,
    DevelopmentPlan,
    PlanStatus,
    SetupInterview,
)
from apps.projects.models import Project, ProjectMembership, SetupStatus
from apps.projects.services import NextStep, ProjectNextStep
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser


def _user(email='owner@example.com') -> CustomUser:
    return CustomUser.objects.create_user(email=email, password='x')


def _project(user) -> Project:
    return Project.objects.create(
        user=user, name='HMS', archetype='startup-senior',
        specialization='fullstack', setup_path='new',
    )


def _plan(user, project, status) -> None:
    interview = SetupInterview.objects.create(
        conversation=Conversation.objects.create(
            kind=ConversationKind.ONBOARDING, project=project,
        ),
    )
    DevelopmentPlan.objects.create(
        interview=interview, user=user, project=project,
        starting_level='L1', calibration_text='x', expected_arc_text='y',
        focus_areas=[], status=status,
    )


def _finish_setup(project, user) -> None:
    project.setup_status = SetupStatus.COMPLETE
    project.save(update_fields=['setup_status'])
    ProjectMembership.objects.filter(project=project, user=user).update(
        onboarding_completed_at=timezone.now(),
    )


def _sprint(project, status, number=1) -> None:
    Sprint.objects.create(
        project=project, number=number, code=f'S{number}',
        name=f'Sprint {number}', status=status,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 14),
    )


class ProjectNextStepTests(TestCase):
    def setUp(self) -> None:
        self.user = _user()
        self.project = _project(self.user)

    def _step(self, user=None) -> NextStep:
        return ProjectNextStep().for_user(self.project, user or self.user)

    def test_should_start_at_the_first_conversation(self) -> None:
        self.assertEqual(self._step(), NextStep.FIRST_CONVERSATION)

    def test_should_ask_for_plan_review_once_a_draft_exists(self) -> None:
        _plan(self.user, self.project, PlanStatus.DRAFT)
        self.assertEqual(self._step(), NextStep.PLAN_REVIEW)

    def test_should_go_back_to_the_conversation_when_the_draft_expired(self) -> None:
        _plan(self.user, self.project, PlanStatus.EXPIRED)
        self.assertEqual(self._step(), NextStep.FIRST_CONVERSATION)

    def test_should_offer_the_first_sprint_once_the_plan_is_accepted(self) -> None:
        _finish_setup(self.project, self.user)
        self.assertEqual(self._step(), NextStep.FIRST_SPRINT)

    def test_should_ignore_sprints_still_drafted_in_the_studio(self) -> None:
        _finish_setup(self.project, self.user)
        _sprint(self.project, SprintStatus.DRAFT)
        self.assertEqual(self._step(), NextStep.FIRST_SPRINT)

    def test_should_say_a_sprint_is_running_when_one_is_active(self) -> None:
        _finish_setup(self.project, self.user)
        _sprint(self.project, SprintStatus.ACTIVE)
        self.assertEqual(self._step(), NextStep.SPRINT_RUNNING)

    def test_should_say_a_sprint_is_running_when_one_is_planned(self) -> None:
        _finish_setup(self.project, self.user)
        _sprint(self.project, SprintStatus.PLANNED)
        self.assertEqual(self._step(), NextStep.SPRINT_RUNNING)

    def test_should_be_between_sprints_after_the_last_one_closed(self) -> None:
        _finish_setup(self.project, self.user)
        _sprint(self.project, SprintStatus.COMPLETED)
        self.assertEqual(self._step(), NextStep.BETWEEN_SPRINTS)

    def test_should_keep_a_new_member_in_their_own_first_conversation(self) -> None:
        _finish_setup(self.project, self.user)
        _sprint(self.project, SprintStatus.ACTIVE)
        member = _user('member@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        self.assertEqual(self._step(member), NextStep.FIRST_CONVERSATION)


class ProjectNextStepSerializerTests(APITestCase):
    def test_should_expose_next_step_on_the_project(self) -> None:
        user = _user()
        project = _project(user)
        _plan(user, project, PlanStatus.DRAFT)
        self.client.force_authenticate(user)
        response = self.client.get(f'/api/projects/{project.id}/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['next_step'], 'plan_review')
