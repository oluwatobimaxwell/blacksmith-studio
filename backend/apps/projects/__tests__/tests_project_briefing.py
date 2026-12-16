"""The EM's project briefing: the facts it is written from, keeping it, and asking for a fresh one."""

from __future__ import annotations

from datetime import date, timedelta
from unittest.mock import patch

from django.core.cache import cache
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.deployments.enums import DeploymentState, EnvironmentKind
from apps.deployments.models import Deployment, Environment
from apps.projects.models import ProjectBriefing
from apps.projects.services import ProjectBriefingService
from apps.projects.services.project_briefing import BriefingDraft, BriefingFactsCollector, BriefingPrompt
from apps.sprints.models import SprintStatus, Task, TaskStatus
from apps.sprints.services.__tests__._factories import seed_project, seed_sprint, seed_user


class _FakeWriter:
    def __init__(self, body: str = 'We shipped 2 tasks. PAY-9 is blocked.') -> None:
        self.body = body
        self.calls = 0

    def write(self, *, project, user, facts):
        self.calls += 1
        return BriefingDraft(body=self.body, model_id='test-model', agent_slug='adaeze') if self.body else None


class BriefingFactsTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = seed_user()
        self.project = seed_project(self.user)

    def _running_sprint(self):
        today = timezone.now().date()
        return seed_sprint(
            self.project, status=SprintStatus.ACTIVE, code='S05', name='Payments',
            start=today - timedelta(days=4), end=today + timedelta(days=5),
        )

    def test_should_call_a_project_with_nothing_running_quiet(self) -> None:
        facts = BriefingFactsCollector().collect(self.project)

        self.assertTrue(facts.is_quiet)
        self.assertIsNone(facts.sprint)

    def test_should_read_the_running_sprint_its_blocks_and_a_failed_deploy(self) -> None:
        sprint = self._running_sprint()
        Task.objects.create(sprint=sprint, title='Card payments', code='PAY-12', status=TaskStatus.DONE, completed_at=timezone.now())
        Task.objects.create(sprint=sprint, title='Payment webhooks', code='PAY-9', status=TaskStatus.BLOCKED)
        Task.objects.create(sprint=sprint, title='Refunds', code='PAY-14', status=TaskStatus.IN_REVIEW)
        staging = Environment.objects.create(project=self.project, kind=EnvironmentKind.STAGING, label='Staging')
        Deployment.objects.create(environment=staging, name='atlas', compose_file='compose.yml', state=DeploymentState.FAILED)

        facts = BriefingFactsCollector().collect(self.project)

        self.assertFalse(facts.is_quiet)
        self.assertEqual((facts.sprint.code, facts.sprint.done, facts.sprint.in_scope), ('S05', 1, 3))
        self.assertEqual(facts.sprint.day, 5)
        self.assertEqual([task.code for task in facts.blocked], ['PAY-9'])
        self.assertEqual(facts.failed_environments, ['Staging'])
        self.assertEqual(facts.shipped_this_week, 1)

    def test_should_give_the_em_the_facts_and_the_task_codes(self) -> None:
        sprint = self._running_sprint()
        Task.objects.create(sprint=sprint, title='Payment webhooks', code='PAY-9', status=TaskStatus.BLOCKED)

        message = BriefingPrompt().message(BriefingFactsCollector().collect(self.project))

        self.assertIn('PAY-9 "Payment webhooks" is blocked', message)
        self.assertIn('Sprint S05 "Payments"', message)
        self.assertIn('No em dashes.', message)


class ProjectBriefingServiceTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = seed_user()
        self.project = seed_project(self.user)
        today = timezone.now().date()
        sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE, start=today, end=today + timedelta(days=9))
        Task.objects.create(sprint=sprint, title='Card payments', code='PAY-12', status=TaskStatus.TODO)

    def test_should_keep_what_the_em_wrote_with_its_facts(self) -> None:
        briefing = ProjectBriefingService(writer=_FakeWriter()).refresh(project=self.project, user=self.user)

        self.assertEqual(briefing.body, 'We shipped 2 tasks. PAY-9 is blocked.')
        self.assertEqual(briefing.generated_by_model, 'test-model')
        self.assertEqual(briefing.facts['sprint']['in_scope'], 1)

    def test_should_keep_nothing_when_the_em_wrote_nothing(self) -> None:
        self.assertIsNone(ProjectBriefingService(writer=_FakeWriter(body='')).refresh(project=self.project, user=self.user))
        self.assertFalse(ProjectBriefing.objects.exists())

    def test_should_not_brief_a_quiet_project(self) -> None:
        quiet = seed_project(self.user, name='Quiet')
        writer = _FakeWriter()

        self.assertIsNone(ProjectBriefingService(writer=writer).refresh(project=quiet, user=self.user))
        self.assertEqual(writer.calls, 0)

    def test_should_call_a_briefing_stale_after_half_a_day(self) -> None:
        service = ProjectBriefingService(writer=_FakeWriter())
        briefing = service.refresh(project=self.project, user=self.user)

        self.assertFalse(service.is_stale(briefing))
        ProjectBriefing.objects.filter(pk=briefing.pk).update(created_at=timezone.now() - timedelta(hours=13))
        briefing.refresh_from_db()
        self.assertTrue(service.is_stale(briefing))

    @patch('apps.projects.tasks.refresh_project_briefing.delay')
    def test_should_queue_one_fresh_briefing_however_often_it_is_asked_for(self, delay) -> None:
        service = ProjectBriefingService()

        self.assertTrue(service.request_refresh(project=self.project, user=self.user))
        self.assertFalse(service.request_refresh(project=self.project, user=self.user))
        self.assertEqual(delay.call_count, 1)
        self.assertTrue(service.is_refreshing(self.project))


class ProjectBriefingViewTests(APITestCase):
    def setUp(self) -> None:
        cache.clear()
        self.user = seed_user()
        self.project = seed_project(self.user)
        self.client.force_authenticate(self.user)

    def test_should_say_there_is_no_briefing_yet_and_that_one_is_due(self) -> None:
        response = self.client.get(f'/api/projects/{self.project.pk}/briefing/')

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data, {'briefing': None, 'is_stale': True, 'is_refreshing': False})

    def test_should_return_the_newest_briefing(self) -> None:
        ProjectBriefing.objects.create(project=self.project, body='Older.')
        ProjectBriefing.objects.create(project=self.project, body='Newest.')

        response = self.client.get(f'/api/projects/{self.project.pk}/briefing/')

        self.assertEqual(response.data['briefing']['body'], 'Newest.')
        self.assertFalse(response.data['is_stale'])

    @patch('apps.projects.tasks.refresh_project_briefing.delay')
    def test_should_queue_a_fresh_briefing_on_request(self, delay) -> None:
        response = self.client.post(f'/api/projects/{self.project.pk}/briefing/refresh/')

        self.assertEqual(response.status_code, 202, response.data)
        self.assertTrue(response.data['is_refreshing'])
        delay.assert_called_once_with(str(self.project.pk), self.user.pk)

    def test_should_refuse_a_project_the_person_is_not_on(self) -> None:
        stranger = seed_user('stranger@example.com')
        self.client.force_authenticate(stranger)

        self.assertEqual(self.client.get(f'/api/projects/{self.project.pk}/briefing/').status_code, 404)
