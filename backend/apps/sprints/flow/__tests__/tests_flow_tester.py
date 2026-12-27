"""Automatic Test: the tester runs the ticket's test cases on its preview in place of its owner, and passes the
ticket on, sends it back to Build, or hands it to its owner, a few rounds at most."""

from __future__ import annotations

from unittest import mock

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.stages.on_test.actions import RunTestAgent
from apps.sprints.flow.lifecycle.stages.on_test.tester_brief import TesterBrief
from apps.sprints.models import FlowActionRunStatus, QaCaseResult, TaskStatus


class FlowTesterTests(FlowTesterCase):
    def test_should_ask_the_tester_with_the_cases_to_run(self) -> None:
        task = self.tested()

        self.assertEqual(self.run_of(task).status, FlowActionRunStatus.RUNNING)
        brief = self.last_brief(task)
        self.assertIn('Case 1', brief)
        self.assertIn('use_preview', brief)
        self.assertIn('round 1 of 3', brief)

    def test_should_have_the_tester_write_cases_when_there_are_none(self) -> None:
        task = self.tested(cases=0)

        self.assertIn('save_test_cases', self.last_brief(task))

    def test_should_finish_once_every_case_passed(self) -> None:
        task = self.tested()

        self.mark_all(task)
        self.end_turn(task)

        run = self.run_of(task)
        self.assertEqual((run.status, run.message), (FlowActionRunStatus.DONE, 'Every test case passed.'))
        self.assertEqual(set(task.qa_cases.values_list('marked_by_agent_slug', flat=True)), {self.tester})

    def test_should_finish_when_the_tester_sends_the_ticket_back_to_build(self) -> None:
        task = self.tested()

        self.mark_all(task, QaCaseResult.FAILED)
        with mock.patch(
            'apps.sprints.services.tasks.stage_routes.flow_stage_route.FlowStageRoute.review_passed', return_value=True,
        ):
            self.move(task, TaskStatus.BUILD)

        run = self.run_of(task)
        self.assertEqual(
            (run.status, run.message), (FlowActionRunStatus.DONE, 'The tester sent the ticket back to Build.'),
        )

    def test_should_fail_when_the_tester_stops_with_cases_not_run(self) -> None:
        task = self.tested()

        self.end_turn(task)

        run = self.run_of(task)
        self.assertEqual(run.status, FlowActionRunStatus.FAILED)
        self.assertIn('before every test case was run', run.message)
        task.refresh_from_db()
        self.assertEqual(task.blocked_by_agent_slug, self.tester)
        self.assertIn('before every test case was run', task.blocked_reason)
        self.assertIn('Its chat shows how far it got', task.blocked_reason)

    def test_should_ask_for_a_hand_back_rather_than_build_on_the_last_round(self) -> None:
        task = self.ticket(TaskStatus.TEST)

        brief = TesterBrief(task, round_=RunTestAgent.MOST_ROUNDS, most=RunTestAgent.MOST_ROUNDS).text()

        self.assertIn('this is the last round, so hand the ticket to its owner', brief)
        self.assertNotIn('set_task_status', brief)

    def test_should_count_each_time_the_ticket_came_back_as_a_round(self) -> None:
        task = self.tested()
        self.mark_all(task, QaCaseResult.FAILED)
        with mock.patch(
            'apps.sprints.services.tasks.stage_routes.flow_stage_route.FlowStageRoute.review_passed', return_value=True,
        ):
            self.move(task, TaskStatus.BUILD)
        self.end_turn(task)
        self.move(task, TaskStatus.TEST)
        self.end_turn(task)

        self.assertIn('round 2 of 3', self.last_brief(task))

    def test_should_leave_test_to_a_person_when_it_is_not_automatic(self) -> None:
        self.settings.automatic_stages = []
        self.settings.save()

        task = self.tested()

        self.assertFalse(task.flow_action_runs.filter(action='RunTestAgent').exists())
