"""The agent links a chat's test cases to the chat's tickets, and reads which each checks."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.previews.__tests__._factories import seed_starter_project
from apps.sprints.__tests__.factories import make_sprint, write_chat_cases_for_ticket
from apps.sprints.models import ProjectSession
from apps.sprints.utils.enums import ProjectSessionKind
from studio.agent.tools.base import StudioContext, Surface
from studio.agent.tools.knowledge.checks.link_test_cases import LinkTestCasesTool
from studio.agent.tools.knowledge.checks.read_test_cases import ReadTestCasesTool


class LinkTestCasesTests(APITestCase):
    def setUp(self) -> None:
        project = seed_starter_project()
        self.user = project.user
        self.client.force_authenticate(self.user)
        self.session = ProjectSession.objects.create(
            project=project, user=self.user, kind=ProjectSessionKind.CODE, agent_slug=AgentSlug.RAVI,
        )
        self.ctx = StudioContext(user=self.user, project=project, surface=Surface.CODE, session=self.session)
        self.ticket = write_chat_cases_for_ticket(self.session, make_sprint(project), self.user)
        self.case = self.session.qa_cases.get(title='Header still fits')

    def link(self, arguments: dict):
        return LinkTestCasesTool().call(self.ctx, arguments)

    def test_should_link_a_chats_case_to_a_ticket_and_unlink_it(self) -> None:
        linked = self.link({'cases': [str(self.case.pk)], 'ticket': 'ldg-7'})
        on_ticket = self.client.get(f'/api/tasks/{self.ticket.pk}/qa/').json()['total']
        unlinked = self.link({'cases': [str(self.case.pk)]})

        self.assertEqual(linked.data['text'], 'Linked 1 test case to LDG-7.')
        self.assertEqual(on_ticket, 2)
        self.assertTrue(unlinked.is_ok)
        self.case.refresh_from_db()
        self.assertIsNone(self.case.ticket)

    def test_should_refuse_a_ticket_the_chat_does_not_work_and_ids_that_are_not_cases(self) -> None:
        stranger = self.link({'cases': [str(self.case.pk)], 'ticket': 'LDG-99'})
        not_ids = self.link({'cases': ['nope'], 'ticket': 'LDG-7'})

        self.assertFalse(stranger.is_ok or not_ids.is_ok)
        self.case.refresh_from_db()
        self.assertIsNone(self.case.ticket)

    def test_should_read_each_case_with_its_id_and_the_ticket_it_checks(self) -> None:
        text = ReadTestCasesTool().call(self.ctx, {}).data['text']

        self.assertIn('Logs out\n  Checks: LDG-7', text)
        self.assertIn(f'Id: {self.case.pk}', text)
