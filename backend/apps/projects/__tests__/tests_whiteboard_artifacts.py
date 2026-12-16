"""Whiteboards through the API and the agent: made and saved by the editor, refused outside a team, their pictures kept
in the bucket, and drawn for the agent to look at."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock
from uuid import uuid4

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.context import AgentContext
from apps.organizations.__tests__.factories import make_workspace
from apps.organizations.enums import OrganizationKind
from apps.projects.artifacts import ArtifactWriter
from apps.projects.artifacts.types.canvas.whiteboard_images import WhiteboardImages
from apps.projects.models import (
    Archetype,
    ContentOrigin,
    DocumentFormat,
    DocumentKind,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.uploads.enums import UploadPurpose, UploadState
from apps.uploads.models import Upload
from apps.uploads.services.bucket import StoredObject
from apps.users.models import CustomUser
from studio.agent.bridge import FrameworkTool
from studio.agent.tools.writing.docs.view_whiteboard import ViewWhiteboardTool
from utils.renderer import Renderer

ViewWhiteboard = FrameworkTool.of(ViewWhiteboardTool)

BOARD = {
    'elements': {
        'app': {'id': 'app', 'type': 'shape', 'kind': 'rounded', 'text': 'App', 'x': 0, 'y': 0, 'w': 200, 'h': 80},
    },
    'order': ['app'],
}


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


class WhiteboardApiTests(APITestCase):
    _URL = '/api/projects/documents/'

    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.client.force_authenticate(self.user)

    def _create(self, project: Project, **over):
        payload = {'project_id': str(project.pk), 'kind': DocumentKind.OTHER, 'title': 'Flow', 'format': 'whiteboard'}
        return self.client.post(self._URL, {**payload, **over}, format='json')

    def test_should_make_an_empty_board_and_save_the_editors_board(self) -> None:
        made = self._create(_project(self.user))
        saved = self.client.patch(f'{self._URL}{made.data["id"]}/', {'content': {'board': BOARD}}, format='json')

        self.assertEqual(made.status_code, 201, made.data)
        self.assertEqual(saved.status_code, 200, saved.data)
        board = ProjectDocument.objects.get(pk=made.data['id'])
        self.assertEqual((board.content, board.body), ({'board': BOARD}, 'App'))

    def test_should_refuse_a_board_outside_a_team_workspace(self) -> None:
        r = self._create(_project(self.user, kind=OrganizationKind.SCHOOL))

        self.assertEqual(r.status_code, 400, r.data)


class ViewWhiteboardToolTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.project = _project(self.user)
        self.ctx = AgentContext(user=self.user, project=self.project, agent_slug=AgentSlug.NALEDI)
        self.board = ProjectDocument.objects.create(
            project=self.project,
            title='Request flow',
            kind=DocumentKind.OTHER,
            format=DocumentFormat.WHITEBOARD,
            content={'board': BOARD},
            body='App',
            content_origin=ContentOrigin.NATIVE,
        )

    def test_should_show_the_agent_a_picture_of_the_board_with_its_reading(self) -> None:
        with mock.patch.object(Renderer, 'run', return_value={'png': 'data:image/png;base64,cG5n'}) as run:
            result = ViewWhiteboard().handle(self.ctx, document_id=str(self.board.pk))

        run.assert_called_once_with('canvas.render', {'board': BOARD, 'files': {}})
        self.assertEqual(result['image'], {'type': 'image', 'media_type': 'image/png', 'data': 'cG5n'})
        self.assertIn('- `app` shape (rounded): App', result['text'])

    def test_should_give_the_reading_alone_when_the_board_cannot_be_drawn(self) -> None:
        result = ViewWhiteboard().handle(self.ctx, document_id=str(self.board.pk))

        self.assertTrue(result['ok'])
        self.assertNotIn('image', result)
        self.assertIn('cannot be drawn just now', result['text'])


class WhiteboardPictureTests(TestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='ada@example.com', password='x', first_name='Ada')
        self.project = _project(self.user)
        self.writer = ArtifactWriter(user=self.user, project=self.project)
        self.bucket = mock.Mock()
        self.bucket.head.side_effect = lambda key: StoredObject(size=10, content_type='image/png')
        self.bucket.get_url.side_effect = lambda key: f'https://signed/{key}'
        self.images = WhiteboardImages(self.bucket)

    def _upload(self, *, owner=None, purpose=UploadPurpose.WHITEBOARD_IMAGE) -> Upload:
        return Upload.objects.create(
            user=self.user,
            purpose=purpose,
            owner_id=str(owner or self.project.pk),
            key=f'whiteboard_image/{uuid4()}/cat.png',
            name='cat.png',
            content_type='image/png',
            size=10,
            expires_at=timezone.now() + timedelta(hours=1),
        )

    def test_should_attach_a_picture_the_writer_uploaded_and_keep_its_file(self) -> None:
        upload = self._upload()

        kept = self.images.kept({str(upload.pk)}, current=None, writer=self.writer)

        upload.refresh_from_db()
        self.assertEqual((kept, upload.state), ({str(upload.pk): upload.key}, UploadState.ATTACHED))

    def test_should_leave_a_picture_not_uploaded_for_this_project_without_its_file(self) -> None:
        elsewhere = self._upload(owner=uuid4())

        kept = self.images.kept({str(elsewhere.pk), 'not-an-id'}, current=None, writer=self.writer)

        self.assertEqual(kept, {})

    def test_should_keep_the_pictures_it_had_and_drop_the_ones_no_longer_shown(self) -> None:
        board = ProjectDocument(content={'board': BOARD, 'images': {'kept': 'a.png', 'gone': 'b.png'}})

        with self.captureOnCommitCallbacks(execute=True):
            kept = self.images.kept({'kept'}, current=board, writer=self.writer)

        self.assertEqual(kept, {'kept': 'a.png'})
        self.bucket.delete.assert_called_once_with('b.png')

    def test_should_sign_a_link_to_each_picture(self) -> None:
        board = ProjectDocument(content={'board': BOARD, 'images': {'u1': 'a.png'}})

        self.assertEqual(self.images.links(board), {'u1': 'https://signed/a.png'})
