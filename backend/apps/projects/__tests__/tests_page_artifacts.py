"""Pages kept as files in storage: put there by the app or a sandbox and taken by their upload, or written from the
server for an agent working there. Made in team workspaces only."""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase
from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.context import AgentContext
from apps.organizations.__tests__.factories import make_workspace
from apps.organizations.enums import OrganizationKind
from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.models import Upload
from apps.users.models import CustomUser

from apps.projects.models import Archetype, DocumentKind, Project, ProjectDocument, SetupPath, Specialization
from studio.agent.bridge import FrameworkTool
from studio.agent.tools.writing.docs.page_upload import PageUploadTool
from studio.agent.tools.writing.docs.write_page import WritePageTool
from studio.agent.tools.writing.docs.read_document import ReadDocumentTool

WritePage = FrameworkTool.of(WritePageTool)
PageUpload = FrameworkTool.of(PageUploadTool)
ReadDocument = FrameworkTool.of(ReadDocumentTool)

HTML = '<h1>Rota</h1><p>Mon: Ada</p>'


def _project(user, *, kind: str | None = OrganizationKind.TEAM) -> Project:
    organization = make_workspace(kind, owner=user) if kind else None
    return Project.objects.create(
        user=user,
        name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
        organization=organization,
    )


class _Bucket:
    """One in-memory bucket for every service that reaches storage."""

    def use_fake_bucket(self) -> FakeBucket:
        bucket = FakeBucket()
        for target in ('apps.projects.artifacts.artifact_files', 'apps.uploads.services.upload_grants'):
            patcher = patch(f'{target}.Bucket', return_value=bucket)
            patcher.start()
            self.addCleanup(patcher.stop)
        return bucket


class PageApiTests(_Bucket, APITestCase):
    _URL = '/api/projects/documents/'

    def setUp(self) -> None:
        self.bucket = self.use_fake_bucket()
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.client.force_authenticate(self.user)

    def _uploaded(self, project: Project, html: str) -> str:
        """What the app does: a grant, then its own PUT straight to the bucket."""
        size = len(html.encode())
        grant = self.client.post(
            '/api/uploads/',
            {
                'purpose': 'artifact',
                'owner_id': str(project.pk),
                'name': 'page.html',
                'content_type': 'text/plain',
                'size': size,
            },
            format='json',
        )
        self.assertEqual(grant.status_code, 201, grant.data)
        upload = Upload.objects.get(pk=grant.data['upload_id'])
        self.bucket.arrive(upload.key, size=size, content_type='text/plain', text=html)
        return str(upload.pk)

    def _create(self, project: Project, **over):
        payload = {'project_id': str(project.pk), 'kind': DocumentKind.OTHER, 'title': 'Rota', 'format': 'page'}
        return self.client.post(self._URL, {**payload, **over}, format='json')

    def test_should_keep_a_page_the_app_put_in_storage_with_its_text_read_out(self) -> None:
        project = _project(self.user)

        r = self._create(project, content={'upload_id': self._uploaded(project, HTML)})

        page = ProjectDocument.objects.get(pk=r.data['id'])
        self.assertEqual(r.status_code, 201, r.data)
        self.assertEqual((r.data['format'], r.data['content'], r.data['body']), ('page', {}, 'Rota\n\nMon: Ada'))
        self.assertTrue(page.file.name.startswith(f'artifact/{project.pk}/'))

    def test_should_refuse_html_sent_through_the_api(self) -> None:
        r = self._create(_project(self.user), content={'html': HTML})

        self.assertEqual(r.status_code, 400)
        self.assertEqual(self.bucket.objects, {})

    def test_should_refuse_a_page_outside_a_team_workspace_before_taking_its_upload(self) -> None:
        project = _project(self.user, kind=None)
        upload_id = self._uploaded(project, HTML)

        r = self._create(project, content={'upload_id': upload_id})

        self.assertEqual((r.status_code, r.data['format']), (400, ['Page artifacts are made in team workspaces only.']))
        self.assertEqual(Upload.objects.get(pk=upload_id).state, 'granted')

    def test_should_refuse_a_grant_for_a_page_over_a_megabyte(self) -> None:
        grant = self.client.post(
            '/api/uploads/',
            {
                'purpose': 'artifact',
                'owner_id': str(_project(self.user).pk),
                'name': 'page.html',
                'content_type': 'text/plain',
                'size': 1024 * 1024 + 1,
            },
            format='json',
        )

        self.assertEqual(grant.status_code, 400)

    def test_should_change_a_page_and_drop_its_old_file(self) -> None:
        project = _project(self.user)
        made = self._create(project, content={'upload_id': self._uploaded(project, HTML)})
        old = ProjectDocument.objects.get(pk=made.data['id']).file.name

        with self.captureOnCommitCallbacks(execute=True):
            r = self.client.patch(
                f'{self._URL}{made.data["id"]}/',
                {'content': {'upload_id': self._uploaded(project, '<p>Tue: Lin</p>')}},
                format='json',
            )

        self.assertEqual(r.data['body'], 'Tue: Lin')
        self.assertIn(old, self.bucket.deleted)

    def test_should_drop_a_pages_file_with_the_page(self) -> None:
        project = _project(self.user)
        made = self._create(project, content={'upload_id': self._uploaded(project, HTML)})
        key = ProjectDocument.objects.get(pk=made.data['id']).file.name

        with self.captureOnCommitCallbacks(execute=True):
            self.client.delete(f'{self._URL}{made.data["id"]}/')

        self.assertIn(key, self.bucket.deleted)


class PageToolTests(_Bucket, TestCase):
    def setUp(self) -> None:
        self.bucket = self.use_fake_bucket()
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')

    def _ctx(self, project: Project) -> AgentContext:
        return AgentContext(user=self.user, project=project, agent_slug=AgentSlug.NALEDI)

    def test_should_write_a_page_sent_from_the_server_to_storage(self) -> None:
        project = _project(self.user)

        result = WritePage().handle(self._ctx(project), title='Rota', html=HTML)

        page = ProjectDocument.objects.get(project=project, title='Rota')
        self.assertTrue(result['ok'], result)
        self.assertEqual(
            (page.format, page.body, self.bucket.texts[page.file.name]), ('page', 'Rota\n\nMon: Ada', HTML)
        )

    def test_should_take_a_page_the_sandbox_put_in_storage(self) -> None:
        project = _project(self.user)
        size = len(HTML.encode())

        granted = PageUpload().handle(self._ctx(project), size=size)
        self.bucket.arrive(
            Upload.objects.get(pk=granted['upload_id']).key, size=size, content_type='text/plain', text=HTML
        )
        result = WritePage().handle(self._ctx(project), title='Rota', upload_id=granted['upload_id'])

        page = ProjectDocument.objects.get(project=project, title='Rota')
        self.assertTrue(result['ok'], result)
        self.assertIn('curl -sf -X PUT', granted['command'])
        self.assertEqual(page.body, 'Rota\n\nMon: Ada')

    def test_should_refuse_a_page_outside_a_team_workspace(self) -> None:
        project = _project(self.user, kind=None)

        result = WritePage().handle(self._ctx(project), title='Rota', html=HTML)

        self.assertFalse(result['ok'])
        self.assertEqual(self.bucket.objects, {})

    def test_should_read_a_page_with_its_html(self) -> None:
        project = _project(self.user)
        WritePage().handle(self._ctx(project), title='Rota', html=HTML)
        page = ProjectDocument.objects.get(project=project, title='Rota')

        result = ReadDocument().handle(self._ctx(project), document_id=str(page.pk))

        self.assertIn(f'```html\n{HTML}\n```', result['text'])


class PageToolSurfaceTests(TestCase):
    def test_should_give_code_chats_both_page_tools_and_chat_only_write_page(self) -> None:
        from studio.agent.tools.base import Capability, Surface, ToolRegistry

        code = {tool.name for tool in ToolRegistry.tools(list(Capability), Surface.CODE)}
        chat = {tool.name for tool in ToolRegistry.tools(list(Capability), Surface.CHAT)}

        self.assertTrue({'write_page', 'page_upload'} <= code)
        self.assertIn('write_page', chat)
        self.assertNotIn('page_upload', chat)
