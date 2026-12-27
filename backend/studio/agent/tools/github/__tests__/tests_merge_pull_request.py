"""`merge_pull_request` in a chat: the chat's own pull request, or one of its tickets' own, by its code."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.sprints.__tests__.factories import make_sprint, make_task
from apps.sprints.models import ProjectSession, SessionTicket
from apps.sprints.utils.enums import ProjectSessionKind
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.github.merge_pull_request import MergePullRequestTool

MERGE = 'apps.github.services.pull_request_merge.PullRequestMerge.merge'


class MergePullRequestToolTests(TestCase):
    def setUp(self) -> None:
        project = seed_starter_project()
        self.session = ProjectSession.objects.create(
            project=project, user=project.user, kind=ProjectSessionKind.CODE, agent_slug=AgentSlug.RAVI
        )
        self.ticket = make_task(make_sprint(project))
        type(self.ticket).objects.filter(pk=self.ticket.pk).update(code='LDG-7')
        self.ticket.refresh_from_db()
        SessionTicket.objects.create(session=self.session, task=self.ticket, added_by=project.user)
        self.ctx = StudioContext(user=project.user, project=project, surface=Surface.CODE, session=self.session)

    def merge(self, arguments: dict):
        return MergePullRequestTool().call(self.ctx, arguments)

    def test_should_merge_the_pull_request_of_the_ticket_it_names(self) -> None:
        with mock.patch(MERGE, return_value=mock.Mock(pr_number=9, base_ref='main')) as merge:
            said = self.merge({'ticket': 'ldg-7'})

        self.assertEqual(merge.call_args.kwargs['subject'], self.ticket)
        self.assertEqual(said.data['text'], 'Merged pull request #9 into main.')

    def test_should_merge_the_chats_own_without_a_ticket(self) -> None:
        with mock.patch(MERGE, return_value=mock.Mock(pr_number=7, base_ref='main')) as merge:
            self.merge({})

        self.assertEqual(merge.call_args.kwargs['subject'], self.session)

    def test_should_refuse_a_ticket_the_chat_works_not(self) -> None:
        with mock.patch(MERGE) as merge:
            said = self.merge({'ticket': 'NOPE-1'})

        merge.assert_not_called()
        self.assertFalse(said.is_ok)
