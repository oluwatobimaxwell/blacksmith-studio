"""A teammate in a Docs chat reading the project's docs and writing them, and knowing which one is open."""

from __future__ import annotations

from django.urls import reverse
from rest_framework.test import APITestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.previews.__tests__._factories import seed_starter_project
from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind

from apps.projects.models import ContentOrigin, DocumentFormat, DocumentKind, ProjectDocument


class AgentDocumentTests(StandInTeam, APITestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.session = ProjectSessionService().start(self.project, self.project.user, ProjectSessionKind.DOCS)
        sandbox = Sandbox.objects.create(project=self.project, session=self.session, state=SandboxState.READY)
        self.token = GitGrants().open(sandbox=sandbox, branch='docs/x').agent_tools_url.rstrip('/').split('/')[-2]

    def ask(self, name: str, **data) -> tuple[int, str]:
        url = reverse('session-tool', kwargs={'token': self.token, 'name': name})
        answer = self.client.post(url, data, format='json')
        return answer.status_code, answer.content.decode()

    def test_should_open_a_docs_chat_with_the_pm(self) -> None:
        self.assertEqual(self.session.agent_slug, 'naledi')

    def test_should_add_a_doc_by_the_teammate_and_list_it(self) -> None:
        status, said = self.ask('write_document', title='Architecture', summary='How it fits together.', body='## Parts\n\nAn API and a web app.')

        doc = ProjectDocument.objects.get(project=self.project, title='Architecture')
        self.assertEqual((status, doc.kind, doc.created_by_agent_slug), (200, DocumentKind.OTHER, 'naledi'))
        self.assertIn(str(doc.pk), said)
        self.assertIn(f'{doc.pk} · Other · Architecture: How it fits together.', self.ask('documents')[1])

    def test_should_replace_a_doc_by_its_id_and_read_it_back(self) -> None:
        doc = ProjectDocument.objects.create(project=self.project, kind=DocumentKind.OTHER, title='Old', body='old')

        status, _ = self.ask('update_document', document_id=str(doc.pk), title='New', body='## Now\n\nNew body.')
        read_status, text = self.ask('read_document', document_id=str(doc.pk))

        self.assertEqual((status, read_status), (200, 200))
        self.assertIn('# New', text)
        self.assertIn('New body.', text)

    def test_should_write_markdown_for_the_doc_editor_to_turn_into_blocks(self) -> None:
        doc = ProjectDocument.objects.create(
            project=self.project, kind=DocumentKind.OTHER, title='Old', body='old', content={'blocks': []},
        )

        self.ask('update_document', document_id=str(doc.pk), body='## Now')
        doc.refresh_from_db()

        self.assertEqual((doc.body, doc.content, doc.content_origin), ('## Now', {}, ContentOrigin.AGENT))

    def test_should_refuse_to_write_the_body_of_an_uploaded_file(self) -> None:
        doc = ProjectDocument.objects.create(
            project=self.project, kind=DocumentKind.REFERENCE, format=DocumentFormat.FILE, title='Brief', file='docs/brief.pdf',
        )

        status, said = self.ask('update_document', document_id=str(doc.pk), body='## Now')

        self.assertEqual(status, 409)
        self.assertIn('an uploaded file', said)

    def test_should_keep_what_the_teammate_writes_and_changes_as_this_chats(self) -> None:
        changed = ProjectDocument.objects.create(project=self.project, kind=DocumentKind.OTHER, title='Old', body='old')
        ProjectDocument.objects.create(project=self.project, kind=DocumentKind.OTHER, title='Untouched', body='as it was')

        self.ask('write_document', title='Architecture', body='## Parts\n\nAn API.')
        self.ask('update_document', document_id=str(changed.pk), body='## Now\n\nNew body.')
        self.client.force_authenticate(self.project.user)
        listed = self.client.get('/api/projects/documents/', {'project_id': str(self.project.pk), 'session_id': str(self.session.pk)})

        titles = {doc['title'] for doc in listed.data['results']}
        self.assertEqual(titles, {'Architecture', 'Old'})

    def test_should_save_a_new_doc_given_no_id(self) -> None:
        status, _ = self.ask('write_document', title='Setup', body='## Run it\n\nmake up')

        self.assertEqual(status, 200)
        self.assertTrue(ProjectDocument.objects.filter(project=self.project, title='Setup').exists())

    def test_should_refuse_an_id_no_doc_has(self) -> None:
        status, _ = self.ask('update_document', document_id='7a1d2c3b-4e5f-4a6b-8c9d-0e1f2a3b4c5d', title='Setup')

        self.assertEqual(status, 404)
        self.assertFalse(ProjectDocument.objects.filter(title='Setup').exists())

    def test_should_point_at_the_set_doc_rather_than_add_a_second(self) -> None:
        goals = ProjectDocument.objects.create(project=self.project, kind=DocumentKind.GOALS, title='Goals', body='x')

        status, said = self.ask('write_document', kind='goals', title='Goals again', body='y')

        self.assertEqual(status, 409)
        self.assertIn(str(goals.pk), said)
        self.assertEqual(self.project.documents.filter(kind=DocumentKind.GOALS).count(), 1)

    def test_should_refuse_a_doc_with_no_body_or_of_another_project(self) -> None:
        self.assertEqual(self.ask('write_document', title='Empty', body=' ')[0], 400)
        self.assertEqual(self.ask('read_document', document_id='00000000-0000-0000-0000-000000000000')[0], 404)
