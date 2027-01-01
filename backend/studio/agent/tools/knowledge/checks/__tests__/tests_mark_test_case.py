"""`mark_test_case` marks a ticket's case only for Flow's tester, in its own turn on that ticket, while Test is automatic
and Flow waits on that turn. Anyone else is refused, and the case stays as it was."""

from __future__ import annotations

from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.models import FlowSettings, QaCaseResult, TaskRun, TaskStatus
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.knowledge.checks.mark_test_case import MarkTestCaseTool


class MarkTestCaseToolTests(FlowTesterCase):
    def mark(self, task, turn):
        chat = turn.session
        case = QaChecklistService().cases(task).first()
        ctx = StudioContext(
            user=self.owner,
            project=self.project,
            surface=Surface.CODE,
            session=chat,
            agent_slug=turn.agent_slug,
            turn=turn,
        )
        said = MarkTestCaseTool().call(ctx, {'case_id': str(case.pk), 'result': 'passed', 'note': 'It worked.'})
        case.refresh_from_db()
        return said, case

    def test_should_mark_a_case_in_the_testers_own_turn(self) -> None:
        task = self.tested()

        said, case = self.mark(task, self.live_turn(task))

        self.assertTrue(said.is_ok)
        self.assertEqual(case.result, QaCaseResult.PASSED)

    def test_should_let_a_turn_a_person_started_mark_a_case_at_their_word(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        TaskRun.objects.filter(pk=turn.pk).update(flow={})
        turn.refresh_from_db()

        said, case = self.mark(task, turn)

        self.assertTrue(said.is_ok)
        self.assertEqual(case.result, QaCaseResult.PASSED)

    def test_should_refuse_once_test_is_no_longer_automatic(self) -> None:
        task = self.tested()
        FlowSettings.objects.filter(project=self.project).update(automatic_stages=[])

        said, case = self.mark(task, self.live_turn(task))

        self.assertEqual(said.reason, 'forbidden')
        self.assertEqual(case.result, QaCaseResult.UNTESTED)

    def test_should_refuse_a_testers_turn_flow_no_longer_waits_on(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        task.flow_action_runs.filter(action='RunTestAgent').update(turn=None, chat=None)

        said, case = self.mark(task, turn)

        self.assertEqual(said.reason, 'forbidden')
        self.assertEqual(case.result, QaCaseResult.UNTESTED)

    def test_should_refuse_a_testers_turn_once_the_ticket_left_test(self) -> None:
        task = self.tested()
        turn = self.live_turn(task)
        type(task).objects.filter(pk=task.pk).update(status=TaskStatus.BUILD)

        said, case = self.mark(task, turn)

        self.assertEqual(said.reason, 'forbidden')
        self.assertEqual(case.result, QaCaseResult.UNTESTED)

    def test_should_not_count_a_pass_made_before_a_push(self) -> None:
        from apps.github.models import PullRequest

        task = self.tested(cases=1)
        type(task).objects.filter(pk=task.pk).update(github_pr_number=9)
        task.refresh_from_db()
        pr = PullRequest.objects.create(
            project=self.project,
            task=task,
            pr_number=9,
            repo_full_name='acme/atlas',
            head_branch='t',
            head_sha='a' * 40,
        )
        self.mark(task, self.live_turn(task))
        self.assertEqual(QaChecklistService().progress(task).passed, 1)

        PullRequest.objects.filter(pk=pr.pk).update(head_sha='b' * 40)

        self.assertEqual(QaChecklistService().progress(task).left, 1)
        self.assertIn('earlier commit', QaChecklistService.as_known(QaChecklistService().cases(task).first()))

    def test_should_still_mark_a_chats_own_check_outside_flow(self) -> None:
        from apps.sprints.models import ProjectSession, QaCase
        from apps.sprints.utils.enums import ProjectSessionKind

        chat = ProjectSession.objects.create(project=self.project, user=self.owner, kind=ProjectSessionKind.CODE)
        case = QaCase.objects.create(session=chat, title='The page loads')
        ctx = StudioContext(user=self.owner, project=self.project, surface=Surface.CODE, session=chat)

        said = MarkTestCaseTool().call(ctx, {'case_id': str(case.pk), 'result': 'passed'})

        case.refresh_from_db()
        self.assertTrue(said.is_ok)
        self.assertEqual(case.result, QaCaseResult.PASSED)
