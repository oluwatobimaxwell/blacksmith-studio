"""A code chat's studio: its pushes, test cases, design review and pull request, kept for the chat as a ticket's are."""

from __future__ import annotations

from unittest import mock

from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.github.models import PullRequest
from apps.github.services.pull_request_service import PullRequestService
from apps.previews.__tests__._factories import seed_starter_project

from apps.sprints.models import ProjectSession, QaCase, SessionTicket, TaskMessage, TaskPush, TaskRun
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.tasks.task_push_service import TaskPushService
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.__tests__.factories import make_sprint, make_task

SAY = 'apps.sprints.services.chats.chat_ask.ChatAsk.say'
MERGE = 'apps.github.services.pull_request_merge.PullRequestMerge.merge'


class SessionStudioTests(APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.client.force_authenticate(self.project.user)
        self.session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.CODE)
        ProjectSession.objects.filter(pk=self.session.pk).update(branch='studio/abc')
        self.session.refresh_from_db()

    def url(self, rest: str = '') -> str:
        return f'/api/project-sessions/{self.session.pk}/{rest}'

    def test_should_keep_each_turns_push_for_the_chat(self) -> None:
        run = TaskRun.objects.create(session=self.session, agent_slug=AgentSlug.MAYA)

        TaskPushService().record(run, branch='studio/abc', commit_sha='a' * 40)
        TaskPushService().record(run, branch='studio/abc', commit_sha='b' * 40)
        pushes = self.client.get(self.url('pushes/')).json()

        self.assertEqual([each['commit_sha'][0] for each in pushes], ['b', 'a'])
        self.assertEqual(TaskPush.objects.get(commit_sha='b' * 40).before_sha, 'a' * 40)

    def test_should_keep_the_chats_own_test_cases(self) -> None:
        added = self.client.post(self.url('qa/cases/'), {'title': 'Sign in works'}, format='json')
        checklist = self.client.get(self.url('qa/')).json()

        self.assertEqual(added.status_code, 201)
        self.assertEqual([case['title'] for case in checklist['cases']], ['Sign in works'])
        self.assertTrue(checklist['can_mark'])
        self.assertEqual(QaCase.objects.get().session_id, self.session.pk)

    def test_should_take_design_notes_and_a_verdict_on_the_chats_change(self) -> None:
        self.project.design_review_enabled = True
        self.project.save(update_fields=['design_review_enabled'])

        self.client.post(self.url('design-review/notes/'), {'text': 'The button is cut off.'}, format='json')
        given = self.client.post(
            self.url('design-review/verdict/'), {'result': 'changes_requested', 'note': 'Fix the button.'}, format='json',
        )

        state = given.json()
        self.assertEqual((given.status_code, state['required'], state['result']), (200, True, 'changes_requested'))
        self.assertEqual([note['text'] for note in state['notes']], ['The button is cut off.'])

    def test_should_link_a_pull_request_opened_from_the_chats_branch(self) -> None:
        pr = PullRequestService.get_or_create(project=self.project, pr_number=7, head_branch='studio/abc')

        self.assertEqual((pr.session_id, pr.task_id), (self.session.pk, None))
        self.assertEqual(PullRequest.latest_for(self.session), pr)
        self.assertEqual(self.client.get(self.url('pr/status/')).json()['pull_request']['pr_number'], 7)

    def test_should_show_the_pull_request_the_chat_names_though_a_ticket_owns_its_row(self) -> None:
        ticket = make_task(make_sprint(self.project))
        PullRequest.objects.create(project=self.project, task=ticket, pr_number=9, repo_full_name='octo/repo', head_branch='S1-001-x')
        ProjectSession.objects.filter(pk=self.session.pk).update(github_pr_number=9)

        self.assertEqual(self.client.get(self.url('pr/status/')).json()['pull_request']['pr_number'], 9)

    def test_should_ask_the_teammate_to_merge_the_chats_pull_request(self) -> None:
        PullRequestService.get_or_create(project=self.project, pr_number=7, head_branch='studio/abc')

        with mock.patch(SAY, return_value=self.message()) as say, mock.patch(MERGE) as merge:
            asked = self.client.post(self.url('pr/merge/'))

        self.assertEqual(asked.status_code, 201)
        merge.assert_not_called()
        subject, body = say.call_args.args[1:]
        self.assertEqual(subject, self.session)
        self.assertEqual(body, 'Merge the pull request #7 (studio/abc into its base).')

    def test_should_ask_the_teammate_to_merge_a_tickets_own_pull_request_in_the_chat(self) -> None:
        ticket = make_task(make_sprint(self.project))
        type(ticket).objects.filter(pk=ticket.pk).update(github_pr_number=9, code='LDG-7')
        ticket.refresh_from_db()
        PullRequest.objects.create(
            project=self.project, task=ticket, pr_number=9, repo_full_name='octo/repo', head_branch='S1-001-x'
        )
        SessionTicket.objects.create(session=self.session, task=ticket, added_by=self.project.user)

        with mock.patch(SAY, return_value=self.message()) as say:
            asked = self.client.post(self.url('pr/merge/'), {'ticket': str(ticket.pk)}, format='json')

        self.assertEqual(asked.status_code, 201)
        subject, body = say.call_args.args[1:]
        self.assertEqual(subject, self.session)
        self.assertEqual(body, "Merge LDG-7's pull request #9 (S1-001-x into its base).")

    def test_should_refuse_to_merge_a_ticket_the_chat_works_not(self) -> None:
        ticket = make_task(make_sprint(self.project))

        with mock.patch(SAY) as say:
            asked = self.client.post(self.url('pr/merge/'), {'ticket': str(ticket.pk)}, format='json')

        self.assertEqual(asked.status_code, 400)
        say.assert_not_called()

    def message(self) -> TaskMessage:
        return TaskMessage.objects.create(session=self.session, author=self.project.user, body='Merge it.')
