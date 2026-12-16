"""Comment threads on a whiteboard: on one element or a spot on the board, answered by the agent in words."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.artifacts.comments import AgentThreads
from apps.projects.models import (
    Archetype,
    ArtifactThread,
    DocumentFormat,
    DocumentKind,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


class WhiteboardThreadTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='owner@example.com', password='x', first_name='O')
        self.project = Project.objects.create(
            user=self.user,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.board = ProjectDocument.objects.create(
            project=self.project,
            kind=DocumentKind.OTHER,
            title='Flow',
            format=DocumentFormat.WHITEBOARD,
            content={'board': {'elements': {}, 'order': []}},
        )
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/projects/documents/{self.board.pk}/threads/'

    def _open(self, anchor):
        payload = {'anchor': anchor, 'quote': 'Upload API', 'body': 'Split this in two'}
        return self.client.post(self.url, payload, format='json')

    def test_should_open_a_thread_on_an_element(self) -> None:
        response = self._open({'element_id': 'api', 'extra': 1})

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['anchor'], {'element_id': 'api'})

    def test_should_open_a_thread_on_a_spot_of_the_board(self) -> None:
        response = self._open({'x': 120.456, 'y': -40})

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['anchor'], {'x': 120.5, 'y': -40.0})

    def test_should_refuse_a_thread_that_points_nowhere(self) -> None:
        self.assertEqual(self._open({'x': 'left'}).status_code, 400)

    def test_should_refuse_a_suggested_change_and_say_to_edit_the_board(self) -> None:
        thread_id = self._open({'element_id': 'api'}).data['id']

        said, status = AgentThreads(self.project, 'naledi').suggest(thread_id, {'find': 'a', 'replace': 'b'}, '')

        self.assertEqual(status, 400)
        self.assertIn('write_board', said)
        self.assertFalse(ArtifactThread.objects.get(pk=thread_id).suggestions.exists())
