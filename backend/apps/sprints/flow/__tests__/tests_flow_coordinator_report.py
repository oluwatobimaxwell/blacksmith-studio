"""A stage agent's part done, the chat's own agent tells the person how it ended, before the run finishes."""

from __future__ import annotations

from unittest import mock

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.models import FlowActionRunStatus
from apps.sprints.services.chats.project_session_service import ProjectSessionService


class FlowCoordinatorReportTests(FlowTesterCase):
    def setUp(self) -> None:
        super().setUp()
        self.no_report.stop()

    def tested_and_passed(self):
        task = self.tested()
        self.mark_all(task)
        self.end_turn(task)
        return task

    def test_should_ask_the_chats_own_agent_to_report_once_the_tester_is_done(self) -> None:
        task = self.tested_and_passed()

        run, message = self.run_of(task), self.last_message(task)
        self.assertEqual((run.status, run.report_status), (FlowActionRunStatus.RUNNING, FlowActionRunStatus.DONE))
        self.assertEqual(message.flow['agent'], message.session.agent_slug)
        self.assertTrue(message.flow['reports'])
        self.assertIn('Every test case passed.', message.body)
        self.assertEqual(self.live_turn(task).agent_slug, message.session.agent_slug)

    def test_should_finish_the_run_as_the_part_ended_once_the_agent_has_reported(self) -> None:
        task = self.tested_and_passed()

        self.end_turn(task)

        run = self.run_of(task)
        self.assertEqual((run.status, run.message), (FlowActionRunStatus.DONE, 'Every test case passed.'))

    def test_should_report_a_part_that_failed_and_finish_it_failed(self) -> None:
        task = self.tested()
        self.end_turn(task)

        self.assertIn('before every test case was run', self.last_brief(task))
        self.end_turn(task)

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.FAILED)

    def test_should_finish_without_a_report_when_the_agent_cannot_be_asked(self) -> None:
        task = self.tested()
        self.mark_all(task)

        with mock.patch.object(ProjectSessionService, 'send', side_effect=RuntimeError('no credit')):
            self.end_turn(task)

        run = self.run_of(task)
        self.assertEqual((run.status, run.report_status), (FlowActionRunStatus.DONE, ''))
