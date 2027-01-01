"""Where the reviewer reads in the ticket's chat (`CODE_REVIEW_RUNS_IN`), Review's reviewer takes a turn in that chat
as the ticket enters Review, in place of the codebase worker; where it reads on the worker, the worker reviews it."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from django.utils import timezone

from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.github.services.code_review import ReviewDispatch, ReviewPlan
from apps.projects.models import Project, ProjectMode
from apps.sprints.flow.__tests__._flow_tester_case import FlowTesterCase
from apps.sprints.flow.lifecycle.moves.flow_move import FlowMove
from apps.sprints.flow.lifecycle.moves.flow_step import FlowStep
from apps.sprints.flow.lifecycle.stages.on_review.actions import QueueReview, RunReviewAgent
from apps.sprints.flow.lifecycle.stages.on_review.review_entry import ReviewEntry
from apps.sprints.flow.lifecycle.stages.on_review.rules.has_something_to_review import HasSomethingToReview
from apps.sprints.models import FlowSettings, TaskRun, TaskStatus
from apps.sprints.models.enums import ReviewAskOutcome
from apps.sprints.models.run_phase import RunPhase
from apps.sprints.models.task_run import TaskRunState
from apps.sprints.services.chats.review_in_chat import ReviewInChat
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.tasks import review_in_chat
from apps.sprints.utils.enums import TaskRunKind

HEAD = 'a' * 40


IN_CHAT = {ProjectMode.APPRENTICESHIP: 'chat', ProjectMode.PROFESSIONAL: 'chat'}
ON_WORKER = {ProjectMode.APPRENTICESHIP: 'worker', ProjectMode.PROFESSIONAL: 'worker'}
#: As Experience has it: a learner's project on the worker, a team's in the chat.
BY_MODE = {ProjectMode.APPRENTICESHIP: 'worker', ProjectMode.PROFESSIONAL: 'chat'}


class _ChatReviewCase(FlowTesterCase):
    def setUp(self) -> None:
        super().setUp()
        for patch in (
            mock.patch.object(ReviewPlan, 'allows', return_value=True),
            mock.patch.object(ReviewPlan, 'require'),
            # The ticket has what Review needs to enter: its gate is tested with the gate.
            mock.patch.object(HasSomethingToReview, 'check'),
        ):
            patch.start()
            self.addCleanup(patch.stop)
        self.worker = mock.patch('apps.ai.tasks.review_pr.run_task_pr_review.delay').start()
        # The chat's review job runs at once, as a worker would take it.
        mock.patch(
            'apps.sprints.tasks.review_in_chat.delay', side_effect=lambda task_id: review_in_chat.apply(args=(task_id,))
        ).start()
        self.addCleanup(mock.patch.stopall)
        from apps.ai.team_duties import TeamDuties

        self.reviewer = TeamDuties.reviewer_slug()

    def with_pr(self, task) -> None:
        task.github_pr_number, task.github_branch = 9, 'ldg-9'
        task.save(update_fields=['github_pr_number', 'github_branch'])
        PullRequest.objects.update_or_create(
            project=self.project,
            pr_number=9,
            defaults={
                'task': task,
                'repo_full_name': 'acme/atlas',
                'head_branch': 'ldg-9',
                'head_sha': HEAD,
                'base_ref': 'main',
            },
        )

    def reviewed(self, task, result: str) -> None:
        ReviewRound.objects.create(
            pull_request=PullRequest.objects.get(project=self.project, pr_number=9),
            commit_sha=HEAD,
            posted_at=timezone.now(),
            result=result,
        )

    def in_review(self):
        task = self.ticket(TaskStatus.BUILD)
        self.with_pr(task)
        self.move(task, TaskStatus.REVIEW)
        return task

    def as_mode(self, mode: str) -> None:
        """The project in `mode`, without the save that makes a workplace's projects professional."""
        Project.objects.filter(pk=self.project.pk).update(mode=mode)
        self.project.mode = mode

    def actions_run(self, task) -> list[str]:
        return list(task.flow_action_runs.order_by('created_at').values_list('action', flat=True))

    def reviewer_turns(self, task):
        """The turns playing the reviewer's part: by part, as in Studio one agent plays every part."""
        return TaskRun.objects.filter(session__tickets__task=task, flow__role='reviewer')


class FlowChatReviewTests(_ChatReviewCase):
    @override_settings(CODE_REVIEW_RUNS_IN=IN_CHAT)
    def test_should_ask_the_reviewer_in_the_tickets_chat_as_it_enters_review(self) -> None:
        task = self.in_review()

        message = self.last_message(task)
        self.assertEqual(self.reviewer_turns(task).count(), 1)
        self.assertIn('Review pull request #9', message.body)
        self.assertIn('git diff origin/main...origin/ldg-9', message.body)
        self.assertIn('without checking out any branch', message.body)
        self.assertIn('`blacksmith:code-review` skill, giving it `origin/main...origin/ldg-9` to review', message.body)
        self.assertIn('`post_review`', message.body)
        self.assertEqual(message.flow['role'], 'reviewer')
        self.assertIn(RunReviewAgent.__name__, self.actions_run(task))
        self.assertNotIn(QueueReview.__name__, self.actions_run(task))
        self.worker.assert_not_called()

    @override_settings(CODE_REVIEW_RUNS_IN=BY_MODE)
    def test_should_review_a_teams_project_in_the_tickets_chat(self) -> None:
        self.as_mode(ProjectMode.PROFESSIONAL)
        task = self.in_review()

        self.assertEqual(self.reviewer_turns(task).count(), 1)
        self.worker.assert_not_called()

    @override_settings(CODE_REVIEW_RUNS_IN=BY_MODE)
    def test_should_review_a_learners_project_on_the_worker(self) -> None:
        self.as_mode(ProjectMode.APPRENTICESHIP)
        task = self.in_review()

        self.assertFalse(self.reviewer_turns(task).exists())
        self.worker.assert_called_once_with(task_id=str(task.pk))

    @override_settings(CODE_REVIEW_RUNS_IN=ON_WORKER)
    def test_should_queue_the_review_on_the_worker_where_it_reads_there(self) -> None:
        task = self.in_review()

        self.worker.assert_called_once_with(task_id=str(task.pk))
        self.assertIn(QueueReview.__name__, self.actions_run(task))
        self.assertNotIn(RunReviewAgent.__name__, self.actions_run(task))
        self.assertFalse(self.reviewer_turns(task).exists())

    def test_should_count_the_reviewers_part_done_once_it_reviewed_the_head(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)
        step = FlowStep(FlowMove(task, self.actor), TaskStatus.BUILD, TaskStatus.REVIEW)

        self.assertIsNone(RunReviewAgent().done(step))
        self.reviewed(task, ReviewResult.CHANGES_REQUESTED)
        self.assertEqual(RunReviewAgent().done(step), 'The reviewer asked for changes.')

    def test_should_let_a_ticket_ask_again_for_the_review_it_took_while_another_may_not(self) -> None:
        task, other = self.ticket(TaskStatus.REVIEW), self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)
        step = FlowStep(FlowMove(task, self.actor), TaskStatus.BUILD, TaskStatus.REVIEW)

        self.assertIsNone(ReviewEntry.without_review(step))
        # Its run again, once the busy chat it waited out ended.
        self.assertIsNone(ReviewEntry.without_review(step))
        other.github_pr_number = 9
        other.save(update_fields=['github_pr_number'])
        ended = ReviewEntry.without_review(FlowStep(FlowMove(other, self.actor), TaskStatus.BUILD, TaskStatus.REVIEW))
        self.assertIn('already sent for review', ended.message)

    def test_should_run_review_by_itself_on_every_flow_project(self) -> None:
        self.assertTrue(FlowSettings(project=self.project).is_automatic(TaskStatus.REVIEW))
        self.assertFalse(FlowSettings(project=self.project).is_automatic(TaskStatus.DEPLOY))


class ChatReviewOutsideFlowTests(_ChatReviewCase):
    """`ReviewDispatch` outside a Flow move: a person or the chat's agent asking for a review."""

    @override_settings(CODE_REVIEW_RUNS_IN=IN_CHAT)
    def test_should_ask_the_reviewer_in_the_owners_chat_once_per_commit(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)

        ReviewDispatch.review(task)
        ReviewDispatch.review(task)

        self.assertEqual(self.reviewer_turns(task).count(), 1)
        self.assertIn('Review pull request #9', self.last_brief(task))
        self.assertFalse(self.last_message(task).flow)
        self.worker.assert_not_called()

    @override_settings(CODE_REVIEW_RUNS_IN=IN_CHAT)
    def test_should_wait_for_the_agent_at_work_in_the_chat_before_asking_the_reviewer(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)
        chat = ReviewInChat.chat(task)
        # The chat's own turn, played by the reviewer's agent, as Studio's one agent plays every part.
        at_work = TaskRunService().queue(chat, TaskRunKind.TURN, agent_slug=self.reviewer)

        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.BUSY)
        self.assertFalse(self.reviewer_turns(task).exists())

        TaskRunService().mark(at_work, TaskRunState.SUCCEEDED)
        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.ASKED)
        self.assertEqual(self.reviewer_turns(task).count(), 1)

    @override_settings(CODE_REVIEW_RUNS_IN=IN_CHAT)
    def test_should_ask_the_reviewer_again_while_its_session_waits_between_replies(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        self.with_pr(task)
        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.ASKED)
        reviewing = self.reviewer_turns(task).get()
        TaskRunService().mark(reviewing, TaskRunState.RUNNING)

        # Mid-reply: it is at it already.
        TaskRun.objects.filter(pk=reviewing.pk).update(phase=RunPhase.WRITING)
        sent = self.last_message(task).pk
        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.ASKED)
        self.assertEqual(self.last_message(task).pk, sent)

        # Between replies, after a new push: the open session reads the ask next.
        TaskRun.objects.filter(pk=reviewing.pk).update(phase=RunPhase.READY)
        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.ASKED)
        self.assertNotEqual(self.last_message(task).pk, sent)
        self.assertIn('Review pull request #9', self.last_brief(task))

    def test_should_ask_no_one_for_a_ticket_with_no_chat_and_no_owner(self) -> None:
        task = self.ticket(TaskStatus.REVIEW)
        task.assignee_user = None
        task.save(update_fields=['assignee_user'])
        self.with_pr(task)

        self.assertEqual(ReviewInChat().ask(task), ReviewAskOutcome.NOWHERE)
