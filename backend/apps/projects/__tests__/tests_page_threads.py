"""Comment threads on a page: on one of its elements or on the whole page, answered by the agent in words."""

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


class PageThreadTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(email='owner@example.com', password='x', first_name='O')
        self.project = Project.objects.create(
            user=self.user,
            name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        self.page = ProjectDocument.objects.create(
            project=self.project,
            kind=DocumentKind.OTHER,
            title='Landing',
            format=DocumentFormat.PAGE,
        )
        self.client.force_authenticate(user=self.user)
        self.url = f'/api/projects/documents/{self.page.pk}/threads/'

    def _open(self, anchor):
        payload = {'anchor': anchor, 'quote': 'Get started', 'body': 'Split this in two'}
        return self.client.post(self.url, payload, format='json')

    def test_should_open_a_thread_on_an_element(self) -> None:
        response = self._open({'selector': 'main > a.cta', 'extra': 1})

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['anchor'], {'selector': 'main > a.cta'})

    def test_should_open_a_thread_on_the_whole_page(self) -> None:
        response = self._open({})

        self.assertEqual(response.status_code, 201, response.data)
        self.assertEqual(response.data['anchor'], {})

    def test_should_refuse_a_thread_that_points_nowhere(self) -> None:
        self.assertEqual(self._open({'selector': ''}).status_code, 400)
        self.assertEqual(self._open({'x': 3}).status_code, 400)

    def test_should_refuse_a_suggested_change_and_say_to_edit_the_page(self) -> None:
        thread_id = self._open({'selector': 'h1'}).data['id']

        said, status = AgentThreads(self.project, 'naledi').suggest(thread_id, {'find': 'a', 'replace': 'b'}, '')

        self.assertEqual(status, 400)
        self.assertIn('write_page', said)
        self.assertFalse(ArtifactThread.objects.get(pk=thread_id).suggestions.exists())
