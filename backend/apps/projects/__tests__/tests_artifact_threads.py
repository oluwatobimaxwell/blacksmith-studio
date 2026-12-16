"""Comment threads on an artifact: opened on part of a doc, answered by the agent with a suggestion, decided."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.artifacts import ArtifactRefused
from apps.projects.artifacts.comments import AgentThreads, ArtifactSuggestions, ArtifactThreads
from apps.projects.models import (
    Archetype,
    ArtifactSuggestionStatus,
    ArtifactThreadStatus,
    DocumentFormat,
    DocumentKind,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser

QUOTE = 'Take the top ticket that nobody owns.'


class ArtifactThreadTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='owner@example.com', password='x', first_name='O')
        project = Project.objects.create(
            user=self.user,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.doc = ProjectDocument.objects.create(
            project=project, kind=DocumentKind.OTHER, title='Rules', body=QUOTE, format=DocumentFormat.DOC
        )
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/projects/documents/{self.doc.pk}/threads/'

    def _open(self, **given):
        payload = {'anchor': {'block_id': 'b1'}, 'quote': QUOTE, 'body': 'Make it shorter', **given}
        return self.client.post(self.url, payload, format='json')

    def test_should_open_a_thread_that_waits_for_the_agent(self) -> None:
        response = self._open()

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['anchor'], {'block_id': 'b1'})
        self.assertEqual(response.data['comments'][0]['body'], 'Make it shorter')
        self.assertTrue(response.data['awaiting_agent'])

    def test_should_refuse_a_doc_thread_that_points_at_no_block(self) -> None:
        response = self._open(anchor={})

        self.assertEqual(response.status_code, 400)

    def test_should_stop_waiting_once_the_agent_suggests_a_change(self) -> None:
        thread = ArtifactThreads(self.doc).find(self._open().data['id'])
        ArtifactSuggestions().suggest(thread, {'find': 'that nobody owns', 'replace': 'unowned'}, agent_slug='adaeze')

        shown = self.client.get(self.url).data[0]

        self.assertFalse(shown['awaiting_agent'])
        self.assertEqual(
            shown['suggestions'][0]['change'], {'block_id': 'b1', 'find': 'that nobody owns', 'replace': 'unowned'}
        )

    def test_should_refuse_a_suggestion_outside_the_quoted_text(self) -> None:
        thread = ArtifactThreads(self.doc).find(self._open().data['id'])

        with self.assertRaises(ArtifactRefused):
            ArtifactSuggestions().suggest(thread, {'find': 'elsewhere', 'replace': 'x'}, agent_slug='adaeze')

    def test_should_resolve_the_thread_when_its_suggestion_is_accepted(self) -> None:
        thread = ArtifactThreads(self.doc).find(self._open().data['id'])
        suggestion = ArtifactSuggestions().suggest(thread, {'find': 'nobody', 'replace': 'no one'}, agent_slug='adaeze')

        response = self.client.patch(
            f'{self.url}{thread.pk}/suggestions/{suggestion.pk}/', {'accepted': True}, format='json'
        )

        self.assertEqual(response.status_code, 200, response.data)
        self.assertEqual(response.data['status'], ArtifactThreadStatus.RESOLVED)
        self.assertEqual(response.data['suggestions'][0]['status'], ArtifactSuggestionStatus.ACCEPTED)

    def test_should_keep_the_thread_open_when_its_suggestion_is_rejected(self) -> None:
        thread = ArtifactThreads(self.doc).find(self._open().data['id'])
        suggestion = ArtifactSuggestions().suggest(thread, {'find': 'nobody', 'replace': 'no one'}, agent_slug='adaeze')

        response = self.client.patch(
            f'{self.url}{thread.pk}/suggestions/{suggestion.pk}/', {'accepted': False}, format='json'
        )

        self.assertEqual(response.data['status'], ArtifactThreadStatus.OPEN)

    def test_should_take_a_reply_and_resolve_by_hand(self) -> None:
        thread_id = self._open(asks_agent=False).data['id']

        self.client.post(f'{self.url}{thread_id}/replies/', {'body': 'Agreed'}, format='json')
        response = self.client.patch(f'{self.url}{thread_id}/', {'status': 'resolved'}, format='json')

        self.assertEqual([c['body'] for c in response.data['comments']], ['Make it shorter', 'Agreed'])
        self.assertEqual(response.data['status'], ArtifactThreadStatus.RESOLVED)

    def test_should_hide_threads_from_people_outside_the_project(self) -> None:
        self._open()
        self.client.force_authenticate(user=CustomUser.objects.create_user(email='x@example.com', password='x'))

        self.assertEqual(self.client.get(self.url).status_code, 404)

    def test_should_let_the_agent_reply_and_suggest_by_comment_id(self) -> None:
        thread_id = self._open().data['id']
        agent = AgentThreads(self.doc.project, 'adaeze')

        replied = agent.reply(thread_id, 'On it')
        suggested = agent.suggest(thread_id, {'find': 'that nobody owns', 'replace': 'unowned'}, 'Shortened it.')

        shown = self.client.get(self.url).data[0]
        self.assertEqual((replied[1], suggested[1]), (200, 200))
        self.assertEqual([c['body'] for c in shown['comments']], ['Make it shorter', 'On it', 'Shortened it.'])
        self.assertEqual(shown['comments'][1]['author_agent_slug'], 'adaeze')

    def test_should_not_find_a_comment_in_another_project(self) -> None:
        thread_id = self._open().data['id']
        other = Project.objects.create(
            user=self.user,
            name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )

        self.assertEqual(AgentThreads(other, 'adaeze').reply(thread_id, 'Hi')[1], 404)
