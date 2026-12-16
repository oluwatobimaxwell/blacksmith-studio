"""The reviewer's review of a chat's pull request reaching the chat's agent, and the agent asking for it again."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase
from rest_framework.test import APIClient
from django.utils import timezone

from apps.ai.agent_slugs import AgentSlug
from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.previews.__tests__._factories import seed_starter_project

from apps.sprints.models import ProjectSession, SessionTicket, TaskRun, TaskRunState, TaskStatus
from apps.sprints.services.chats.chat_review import ChatReview
from apps.sprints.services.task_work.session_prompt import SessionPrompt
from apps.sprints.utils.enums import ProjectSessionKind, TaskRunKind
from apps.sprints.__tests__.factories import make_sprint, make_task

FINDING = {'file': 'app/auth.py', 'line': 12, 'severity': 'high', 'summary': 'The token is logged.', 'failure_scenario': 'x'}


class ChatReviewTests(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.session = ProjectSession.objects.create(
            project=self.project, user=self.project.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
            github_pr_number=12,
        )
        self.task = make_task(make_sprint(self.project), status=TaskStatus.IN_REVIEW)
        self.task.github_pr_number = 12
        self.task.save(update_fields=['github_pr_number'])
        SessionTicket.objects.create(session=self.session, task=self.task, added_by=self.project.user)
        self.pr = PullRequest.objects.create(project=self.project, session=self.session, pr_number=12, repo_full_name='acme/app')

    def round(self, result: str, *, ago: timedelta = timedelta()) -> ReviewRound:
        return ReviewRound.objects.create(
            pull_request=self.pr, commit_sha=result[0] * 40, posted_at=timezone.now() - ago, result=result,
            summary_text='Mostly sound.', findings=[FINDING],
        )

    def turn(self, state: str = TaskRunState.QUEUED) -> TaskRun:
        return TaskRun.objects.create(session=self.session, kind=TaskRunKind.TURN, agent_slug=AgentSlug.RAVI, state=state)

    def test_should_tell_the_turn_what_the_reviewer_found_and_to_ask_before_fixing(self) -> None:
        self.round(ReviewResult.CHANGES_REQUESTED)

        brief = ChatReview.brief(self.turn())

        self.assertIn('requested changes on pull request #12', brief)
        self.assertIn('Mostly sound.', brief)
        self.assertIn('`app/auth.py:12` (high): The token is logged.', brief)
        self.assertIn('ask with `AskUserQuestion` whether you should fix it', brief)
        self.assertIn('`request_review`', brief)

    def test_should_say_an_approval_in_a_line(self) -> None:
        self.round(ReviewResult.APPROVED)

        self.assertIn('approved pull request #12', ChatReview.brief(self.turn()))

    def test_should_tell_a_review_only_once_the_chat_has_taken_a_turn_since(self) -> None:
        self.round(ReviewResult.CHANGES_REQUESTED, ago=timedelta(minutes=5))
        self.turn(TaskRunState.SUCCEEDED)

        self.assertEqual(ChatReview.brief(self.turn()), '')

    def test_should_find_the_chat_working_the_tickets_pull_request(self) -> None:
        elsewhere = ProjectSession.objects.create(
            project=self.project, user=self.project.user, kind=ProjectSessionKind.AGENT, agent_slug=AgentSlug.RAVI,
            github_pr_number=13,
        )
        SessionTicket.objects.create(session=elsewhere, task=self.task, added_by=self.project.user)

        self.assertEqual(list(ChatReview.chats_on(self.task)), [self.session])

    def test_should_wake_the_chat_that_works_the_ticket(self) -> None:
        runs = mock.Mock(live_run_for=mock.Mock(return_value=None))

        ChatReview(runs=runs).tell(self.task)

        runs.queue.assert_called_once_with(self.session, TaskRunKind.TURN, agent_slug=AgentSlug.RAVI)

    def test_should_leave_a_running_chat_to_be_told_on_its_next_turn(self) -> None:
        runs = mock.Mock(live_run_for=mock.Mock(return_value=object()))

        ChatReview(runs=runs).tell(self.task)

        runs.queue.assert_not_called()

    def test_should_ask_the_reviewer_again_through_the_chats_ticket_in_review(self) -> None:
        with mock.patch('apps.github.services.code_review.ReviewDispatch.review') as reviewing, \
                mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True):
            refusal = ChatReview.again(self.session)

        self.assertEqual(refusal, '')
        reviewing.assert_called_once_with(self.task, on_commit=False)

    def test_should_move_the_chats_tickets_into_review_together_and_review_them_once(self) -> None:
        self.task.status = TaskStatus.IN_PROGRESS
        self.task.save(update_fields=['status'])
        second = make_task(self.task.sprint, status=TaskStatus.TODO)
        further = make_task(self.task.sprint, status=TaskStatus.QA)
        for ticket in (second, further):
            ticket.github_pr_number = 12
            ticket.save(update_fields=['github_pr_number'])
            SessionTicket.objects.create(session=self.session, task=ticket, added_by=self.project.user)

        with mock.patch('apps.github.services.code_review.ReviewDispatch.review') as reviewing, \
                mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True):
            self.assertEqual(ChatReview.again(self.session), '')

        for ticket in (self.task, second, further):
            ticket.refresh_from_db()
        self.assertEqual((self.task.status, second.status, further.status), (TaskStatus.IN_REVIEW, TaskStatus.IN_REVIEW, TaskStatus.QA))
        reviewing.assert_called_once()
        self.assertEqual(reviewing.call_args.args[0].pk, self.task.pk)

    def test_should_say_why_the_reviewer_cannot_be_asked_once_every_ticket_is_closed(self) -> None:
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        self.assertIn('nothing for the reviewer to review', ChatReview.again(self.session))


    def test_should_ask_the_reviewer_from_the_pull_requests_card(self) -> None:
        client = APIClient()
        client.force_authenticate(self.project.user)
        url = f'/api/project-sessions/{self.session.pk}/request-review/'

        with mock.patch('apps.github.services.code_review.ReviewDispatch.review') as reviewing, \
                mock.patch('apps.github.services.code_review.ReviewPlan.allows', return_value=True):
            asked = client.post(url)
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])
        refused = client.post(url)

        self.assertEqual(asked.status_code, 202)
        reviewing.assert_called_once_with(self.task, on_commit=False)
        self.assertEqual(refused.status_code, 400)
        self.assertIn('nothing for the reviewer to review', refused.json()['detail'])


class ReviewOnlyTurnTests(TestCase):
    def test_should_brief_a_turn_woken_by_the_review_with_it_and_not_as_one_cut_short(self) -> None:
        news = SessionPrompt.news([], '## The reviewer reviewed the pull request')

        self.assertEqual(news, '## The reviewer reviewed the pull request')

    def test_should_keep_the_developers_words_before_the_review(self) -> None:
        news = SessionPrompt.news(['Fix it'], '## The reviewer reviewed')

        self.assertTrue(news.startswith('## The developer says\n\nFix it'))
        self.assertTrue(news.endswith('## The reviewer reviewed'))
