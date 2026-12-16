"""Asking the agent from inside an artifact: a plain chat of its own for each person and artifact, never shown."""

from __future__ import annotations

from unittest import mock

from django.db import IntegrityError, transaction
from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.previews.__tests__._factories import seed_starter_project, seed_user
from apps.projects.artifacts.comments.artifact_threads import ArtifactThreads
from apps.projects.models import ProjectDocument
from apps.sprints.models import ProjectSession, TaskMessage, TaskRun, TaskRunState
from apps.sprints.services.chats.artifact_chats import ArtifactChats
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.studio_notices import StudioNotices
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.page_views import PageViews
from apps.sprints.utils.enums import ProjectSessionKind

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'
TURN = 'apps.sprints.services.chats.artifact_agent_turn.ArtifactAgentTurn.started'


class ArtifactChatsTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.user = self.project.user
        self.client.force_authenticate(self.user)
        self.doc = ProjectDocument.objects.create(
            project=self.project, kind='other', format='whiteboard', title='Uploads'
        )

    def ask(self, body: str = 'Add the bucket'):
        with mock.patch(DISPATCH), mock.patch(TURN):
            return self.client.post(
                '/api/project-sessions/artifact/', {'document': str(self.doc.pk), 'body': body}, format='json'
            )

    def test_should_send_the_ask_in_a_plain_chat_of_the_artifacts_and_start_a_turn(self) -> None:
        asked = self.ask()

        session = ProjectSession.objects.get(artifact=self.doc)
        message = TaskMessage.objects.get(session=session)
        self.assertEqual(asked.status_code, 201)
        self.assertEqual(
            (session.kind, session.user, message.body), (ProjectSessionKind.AGENT, self.user, 'Add the bucket')
        )
        self.assertEqual(message.view, {'kind': 'artifact', 'doc': str(self.doc.pk)})
        self.assertEqual(TaskRun.objects.filter(session=session).count(), 1)

    def test_should_show_the_agent_at_work_on_the_artifact_until_its_turn_ends(self) -> None:
        with mock.patch('apps.realtime_v2.bus.RealtimeBus.document') as bus, mock.patch(DISPATCH):
            self.client.post(
                '/api/project-sessions/artifact/', {'document': str(self.doc.pk), 'body': 'Add it'}, format='json'
            )
            run = TaskRun.objects.get(session__artifact=self.doc)
            with self.captureOnCommitCallbacks(execute=True):
                TaskRunService().mark(run, TaskRunState.RUNNING)
            run.state = TaskRunState.SUCCEEDED
            StudioNotices().ended(run)

        turn = lambda working, waiting: mock.call(  # noqa: E731
            self.project.pk, 'agent_turn', document_id=str(self.doc.pk), working=working, waiting=waiting
        )
        self.assertEqual(
            [c for c in bus.publish.call_args_list if c.args[1] == 'agent_turn'],
            [turn(True, True), turn(True, False), turn(False, False)],
        )

    def test_should_say_the_agent_waits_while_no_machine_is_free(self) -> None:
        self.ask()
        run = TaskRun.objects.get(session__artifact=self.doc)
        with self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(run, TaskRunState.RUNNING)
        with mock.patch('apps.realtime_v2.bus.RealtimeBus.document') as bus, self.captureOnCommitCallbacks(execute=True):
            TaskRunService().mark(run, TaskRunState.QUEUED, message='All machines are busy right now.')

        bus.publish.assert_called_once_with(
            self.project.pk, 'agent_turn', document_id=str(self.doc.pk), working=True, waiting=True
        )
        self.assertTrue(self.client.get(f'/api/projects/documents/{self.doc.pk}/').data['agent_waiting'])

    def test_should_keep_the_agent_at_work_while_another_run_carries_on(self) -> None:
        self.ask()
        run = TaskRun.objects.get(session__artifact=self.doc)
        TaskRun.objects.filter(pk=run.pk).update(state=TaskRunState.FAILED)
        TaskRun.objects.create(
            session=run.session, agent_slug=run.agent_slug, kind=run.kind, state=TaskRunState.RUNNING
        )
        run.state = TaskRunState.FAILED
        with mock.patch('apps.realtime_v2.bus.RealtimeBus.document') as bus:
            StudioNotices().ended(run)

        self.assertNotIn('agent_turn', [c.args[1] for c in bus.publish.call_args_list])

    def test_should_say_an_artifact_opened_mid_turn_has_the_agent_at_work(self) -> None:
        self.ask()
        url = f'/api/projects/documents/{self.doc.pk}/'
        self.assertTrue(self.client.get(url).data['agent_working'])
        self.assertTrue(self.client.get(url).data['agent_waiting'])

        TaskRun.objects.filter(session__artifact=self.doc).update(state=TaskRunState.RUNNING)
        self.assertFalse(self.client.get(url).data['agent_waiting'])

        TaskRun.objects.filter(session__artifact=self.doc).update(state=TaskRunState.SUCCEEDED)
        self.assertFalse(self.client.get(url).data['agent_working'])

    def test_should_stop_the_agents_turn_on_the_artifact(self) -> None:
        self.ask()
        with mock.patch.object(ProjectSessionService, 'stop') as stop:
            stopped = self.client.post(
                '/api/project-sessions/artifact/stop/', {'document': str(self.doc.pk)}, format='json'
            )

        self.assertEqual(stopped.status_code, 204)
        stop.assert_called_once_with(ProjectSession.objects.get(artifact=self.doc))

    def test_should_stop_nothing_when_the_agent_is_not_at_work_on_it(self) -> None:
        with mock.patch.object(ProjectSessionService, 'stop') as stop:
            stopped = self.client.post(
                '/api/project-sessions/artifact/stop/', {'document': str(self.doc.pk)}, format='json'
            )

        self.assertEqual(stopped.status_code, 204)
        stop.assert_not_called()

    def test_should_keep_one_chat_for_each_person_and_artifact(self) -> None:
        self.ask()
        self.ask('And Postgres')

        self.assertEqual(ProjectSession.objects.filter(artifact=self.doc).count(), 1)

    def test_should_leave_the_artifacts_chat_out_of_every_list_of_chats(self) -> None:
        self.ask()
        shown = ProjectSessionService.current(self.project, self.user, ProjectSessionKind.AGENT)

        self.assertIsNone(shown.artifact_id)
        self.assertFalse(
            ProjectSessionService.history(self.project, self.user, ProjectSessionKind.AGENT)
            .filter(artifact=self.doc)
            .exists()
        )
        self.assertFalse(ProjectSessionService.of_person(self.project, self.user).filter(artifact=self.doc).exists())

    def test_should_tell_the_agent_where_it_was_asked_and_not_to_ask_back(self) -> None:
        said = PageViews.spoken(self.project, {'kind': 'artifact', 'doc': str(self.doc.pk)}, 'Add the bucket')

        self.assertIn('inside the artifact "Uploads"', said)
        self.assertIn('Never ask a question here', said)
        self.assertTrue(said.endswith('Add the bucket'))

    def test_should_send_no_notice_of_a_chat_nobody_sees_even_once_its_artifact_is_gone(self) -> None:
        self.ask()
        session = ProjectSession.objects.get(artifact=self.doc)
        with mock.patch('apps.sandboxes.tasks.discard_task_sandboxes.delay'):
            self.doc.delete()
        session.refresh_from_db()
        with mock.patch('apps.notifications.services.NotificationDispatcher.dispatch') as dispatch:
            StudioNotices._dispatch(session, 'studio_chat_reply_done', 'k')

        self.assertIsNone(session.artifact_id)
        dispatch.assert_not_called()

    def test_should_tell_a_refused_ask_in_the_comment_waiting_on_it(self) -> None:
        thread = ArtifactThreads(self.doc).open(
            anchor={'x': 10, 'y': 20}, quote='', body='Add the CDN', asks_agent=True, user=self.user
        )
        with mock.patch.object(ProjectSessionService, 'send', side_effect=TaskMutationError('No credit left.')):
            refused = self.client.post(
                '/api/project-sessions/artifact/', {'document': str(self.doc.pk), 'body': 'Add the CDN'}, format='json'
            )

        thread.refresh_from_db()
        self.assertEqual(refused.status_code, 400)
        self.assertFalse(thread.awaiting_agent)
        self.assertIn('No credit left.', thread.comments.order_by('created_at').last().body)

    def test_should_tell_a_failed_turn_in_the_comment_and_on_the_artifact(self) -> None:
        thread = ArtifactThreads(self.doc).open(
            anchor={'x': 10, 'y': 20}, quote='', body='Add the CDN', asks_agent=True, user=self.user
        )
        self.ask()
        run = TaskRun.objects.get(session__artifact=self.doc)
        run.state, run.message = TaskRunState.FAILED, 'The sandbox would not start.'
        with mock.patch('apps.realtime_v2.bus.RealtimeBus.document') as bus:
            StudioNotices().ended(run)

        thread.refresh_from_db()
        self.assertFalse(thread.awaiting_agent)
        self.assertIn('The sandbox would not start.', thread.comments.order_by('created_at').last().body)
        bus.publish.assert_any_call(
            self.project.pk, 'agent_failed', document_id=str(self.doc.pk), reason='The sandbox would not start.'
        )

    def test_should_share_one_chat_when_it_is_asked_for_twice(self) -> None:
        first = ArtifactChats.of(self.doc, self.user)

        self.assertEqual(ArtifactChats.of(self.doc, self.user), first)
        self.assertTrue(first.hidden)
        with self.assertRaises(IntegrityError), transaction.atomic():
            ProjectSession.objects.create(project=self.project, user=self.user, kind='agent', artifact=self.doc)

    def test_should_leave_its_chats_to_the_project_when_the_project_is_deleted(self) -> None:
        with mock.patch.object(ArtifactChats, 'close') as close:
            self.project.delete()

        close.assert_not_called()

    def test_should_end_the_artifacts_chats_with_it(self) -> None:
        self.ask()
        session = ProjectSession.objects.get(artifact=self.doc)
        with mock.patch('apps.sandboxes.tasks.discard_task_sandboxes.delay'):
            self.doc.delete()

        session.refresh_from_db()
        self.assertIsNotNone(session.deleted_at)

    def test_should_refuse_an_artifact_of_a_project_they_are_not_on(self) -> None:
        self.client.force_authenticate(seed_user('stranger@example.com'))

        self.assertIn(self.ask().status_code, (403, 404))
        self.assertFalse(ProjectSession.objects.filter(artifact=self.doc).exists())
