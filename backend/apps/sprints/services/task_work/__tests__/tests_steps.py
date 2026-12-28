from unittest.mock import patch

from django.test import TestCase


from apps.sprints.models import TaskMessage, TaskRun, TaskRunState
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import seed_teammate_task
from services.developer.implement.prompt import SCOPE

from apps.sprints.services.task_work.steps import TurnStep


def _run(task, kind, **fields):
    return TaskRun.objects.create(task=task, kind=kind, agent_slug='tunde', **fields)


class SandboxRunnerSpendTests(TestCase):
    """A container run is billed like any other: to the project's
    organisation, under the implementation heading."""

    def test_should_hand_the_runner_who_pays(self) -> None:
        from django.test import override_settings

        from services.developer.spend import Spend

        _, project, task = seed_teammate_task()
        run = TaskRun.objects.create(task=task, kind=TaskRunKind.TURN, agent_slug='tunde')
        with override_settings(AGENT_SANDBOXES_ENABLED=True):
            runner = TurnStep._runner(run, author='Tunde')

        self.assertEqual(runner._spend.kind, Spend.IMPLEMENT)
        self.assertEqual(runner._spend.scope.project, project)
        self.assertEqual(runner._spend.scope.user, task.assignee_user)


def sandbox_runner(run: TaskRun):
    """The runner a turn would get with sandboxes on."""
    from django.test import override_settings

    with override_settings(AGENT_SANDBOXES_ENABLED=True):
        return TurnStep._runner(run, author='Tunde')


class WorkingStyleTests(TestCase):
    """A session opens with how its owner wants the teammate to work with them, in the ticket's workspace."""

    def _style(self, task) -> str:
        run = TaskRun.objects.create(task=task, kind=TaskRunKind.TURN, agent_slug='tunde')
        return sandbox_runner(run)._working_style

    def test_should_open_on_the_usual_way_of_working(self) -> None:
        _, _, task = seed_teammate_task()

        self.assertEqual(self._style(task), 'build')

    def test_should_open_on_the_owners_style_in_the_tickets_workspace(self) -> None:
        from apps.users.models import StudioSettings

        _, project, task = seed_teammate_task()
        StudioSettings.objects.create(user=task.assignee_user, organization=project.organization, working_style='teach')

        self.assertEqual(self._style(task), 'teach')


class UnattendedTurnTests(TestCase):
    """A turn Flow started opens with nobody to ask; one a person started opens as it always has, in the same chat."""

    def _unattended(self, *, flow: dict) -> bool:
        from apps.sprints.models import ProjectSession

        _, project, task = seed_teammate_task()
        chat = ProjectSession.objects.create(project=project, user=task.assignee_user, agent_slug='tunde')
        run = TaskRun.objects.create(session=chat, kind=TaskRunKind.TURN, agent_slug='tunde', flow=flow)
        return sandbox_runner(run)._unattended

    def test_should_open_a_turn_flow_started_with_nobody_to_ask(self) -> None:
        self.assertTrue(self._unattended(flow={'role': 'tester', 'stage': 'test', 'task': 't-1'}))

    def test_should_open_a_persons_turn_as_before(self) -> None:
        self.assertFalse(self._unattended(flow={}))


class TicketSessionTests(TestCase):
    """A teammate keeps one session on a ticket, across every run it does there."""

    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def _session(self, kind=TaskRunKind.TURN, *, agent: str = 'tunde'):
        from django.test import override_settings

        # Settled, so the next one asked for is not a second live run on the ticket.
        run = TaskRun.objects.create(task=self.task, kind=kind, agent_slug=agent, state=TaskRunState.SUCCEEDED)
        with override_settings(AGENT_SANDBOXES_ENABLED=True):
            return TurnStep._runner(run, author='Tunde')._session

    def test_should_carry_the_same_session_across_the_teammates_runs(self) -> None:
        self.assertEqual(self._session(), self._session(TaskRunKind.PULL_REQUEST))

    def test_should_give_another_teammate_a_session_of_its_own(self) -> None:
        self.assertNotEqual(self._session(agent='tunde'), self._session(agent='maya'))


class TurnPromptTests(TestCase):
    """What a session is told: the ticket, and the chat so far, when it has
    no transcript to carry on; the developer's words as written when it has."""

    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.task.description = 'Paginate the list.'
        self.task.save()

    def _prompt(self, run, *, carries_on: bool = False):
        from unittest.mock import patch as patch_

        from apps.sprints.services.chats.task_message_service import TaskMessageService
        from apps.sprints.services.task_work.run_inbox import RunInbox

        with (
            patch_.object(TaskMessageService, 'announce'),
            patch_.object(TurnStep, '_carries_on', return_value=carries_on),
        ):
            return TurnStep._prompt(run, RunInbox(run).take())

    def test_should_brief_the_first_turn_with_the_ticket_and_the_words(self) -> None:
        TaskMessage.objects.create(task=self.task, author=self.user, body='Start with the view.')
        run = _run(self.task, TaskRunKind.TURN)

        prompt = self._prompt(run)

        self.assertIn('ATL-7: Add the reviews endpoint', prompt)
        self.assertIn('Paginate the list.', prompt)
        self.assertIn(SCOPE, prompt)
        self.assertIn('Start with the view.', prompt)

    def test_should_send_later_sessions_only_the_words_as_written(self) -> None:
        from django.utils import timezone

        _run(self.task, TaskRunKind.TURN, state=TaskRunState.SUCCEEDED, started_at=timezone.now())
        TaskMessage.objects.create(task=self.task, author=self.user, body='Now add a test.')
        run = _run(self.task, TaskRunKind.TURN)

        prompt = self._prompt(run, carries_on=True)

        self.assertEqual(prompt, 'Now add a test.')

    def test_should_tell_a_session_with_no_transcript_the_chat_so_far(self) -> None:
        from django.utils import timezone

        earlier = _run(self.task, TaskRunKind.TURN, state=TaskRunState.SUCCEEDED, started_at=timezone.now())
        TaskMessage.objects.create(
            task=self.task, author=self.user, body='Use a class based view.', delivered_at=timezone.now()
        )
        TaskMessage.objects.create(task=self.task, author=self.user, body='Why no view?')
        run = _run(self.task, TaskRunKind.TURN)

        with patch(
            'apps.sprints.services.task_work.run_trail_archive.RunTrailArchive.steps',
            side_effect=lambda each: (
                [{'kind': 'said', 'line': 'I added the health view.', 'at': None}] if each.pk == earlier.pk else []
            ),
        ):
            prompt = self._prompt(run, carries_on=False)

        self.assertIn('ATL-7: Add the reviews endpoint', prompt)
        self.assertIn('## The chat so far', prompt)
        self.assertIn('Developer: Use a class based view.', prompt)
        self.assertIn('You: I added the health view.', prompt)
        self.assertIn('Why no view?', prompt)

    def test_should_ask_a_turn_with_nothing_said_to_carry_on(self) -> None:
        self.assertIn('Carry on', self._prompt(_run(self.task, TaskRunKind.TURN)))
