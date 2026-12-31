"""The person's lists of chats and the workspace's lists of sandboxes are told when either changes, so they read
again without a reload."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.previews.__tests__._factories import seed_starter_project
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.workspace_sandbox_events import WorkspaceSandboxEvents

from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'
SESSION_EVENTS = 'apps.realtime_v2.bus.RealtimeBus.project_session.publish'


class SessionListEventsTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.user = self.project.user

    def listed(self, publish) -> list:
        return [call for call in publish.call_args_list if call.args[1] == 'listed']

    def test_should_tell_the_person_when_a_chat_is_started_sent_to_and_deleted(self) -> None:
        service = ProjectSessionService()
        with mock.patch(SESSION_EVENTS) as publish, mock.patch(DISPATCH):
            session = service.start(self.project, self.user, ProjectSessionKind.AGENT, end_others=False)
            service.send(session, author=self.user, body='List the top-level folders.')
            service.delete(session)

        listed = self.listed(publish)
        self.assertEqual(len(listed), 3)
        self.assertEqual(listed[0].args[0], self.user.pk)
        self.assertEqual(
            listed[0].kwargs,
            {'project_id': str(self.project.pk), 'kind': ProjectSessionKind.AGENT, 'session_id': str(session.pk)},
        )

    def test_should_tell_the_workspace_when_one_of_its_sandboxes_changes(self) -> None:
        record = Sandbox.objects.create(project=self.project, endpoint='http://box:1')

        with mock.patch('apps.realtime_v2.bus.RealtimeBus.workspace_sandboxes.publish') as publish:
            WorkspaceSandboxEvents.changed(record)

        publish.assert_called_once_with(self.project.organization_id, 'sandboxes_changed')
