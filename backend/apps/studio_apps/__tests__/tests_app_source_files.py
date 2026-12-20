"""A Studio app a chat works on, read a folder or a file at a time from its latest save, for the chat's Code tab."""

from __future__ import annotations

from unittest.mock import patch

from django.core.cache import cache

from apps.organizations.__tests__.factories import make_user
from apps.projects.models import ProjectMembership
from apps.studio_apps.__tests__._bundles import bundle_zip
from apps.studio_apps.__tests__.tests_app_builds import _AppChatTestCase
from apps.studio_apps.sources import AppSourceHistory
from apps.uploads.enums import UploadPurpose
from apps.uploads.services.upload_grants import UploadGrants


class AppSourceFilesTests(_AppChatTestCase):
    def setUp(self) -> None:
        super().setUp()
        cache.clear()
        patcher = patch('apps.studio_apps.sources.app_source_files.Bucket', return_value=self.bucket)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.session = self._chat(self.admin, app=self.app)
        self.base = f'/api/project-sessions/{self.session.pk}/apps/{self.app.pk}/'

    def _save(self, files: dict[str, str]) -> None:
        archive = bundle_zip(False, files)
        granted = UploadGrants(bucket=self.bucket).grant(
            user=self.admin,
            purpose=UploadPurpose.APP_SOURCE,
            owner_id=str(self.app.pk),
            name='source.zip',
            content_type='application/zip',
            size=len(archive),
        )
        self.bucket.arrive(granted.upload.key, size=len(archive), content_type='application/zip')
        saved = AppSourceHistory(bucket=self.bucket).save(
            user=self.admin, app=self.app, upload_id=str(granted.upload.pk)
        )
        self.bucket.bodies[saved.key] = archive

    def test_should_list_a_folder_of_the_latest_save(self) -> None:
        self._save({'app.json': '{}', 'ui/index.html': '<p>hi</p>'})

        response = self.client.get(self.base + 'entries/')

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(
            sorted((each['name'], each['type']) for each in response.data['entries']),
            [('app.json', 'file'), ('ui', 'dir')],
        )

    def test_should_read_a_file_of_the_latest_save_even_once_let_go_from_the_cache(self) -> None:
        self._save({'ui/index.html': '<p>hi</p>'})
        self.client.get(self.base + 'entries/')
        cache.delete(f'studio_apps:source:{AppSourceHistory.latest(self.app).pk}:ui/index.html')

        response = self.client.get(self.base + 'file/', {'path': 'ui/index.html'})

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.data['content'], '<p>hi</p>')

    def test_should_answer_an_empty_folder_before_the_first_save(self) -> None:
        response = self.client.get(self.base + 'entries/')

        self.assertEqual(response.status_code, 200, response.content)
        self.assertEqual(response.data['entries'], [])

    def test_should_refuse_a_path_out_of_the_save(self) -> None:
        self._save({'app.json': '{}'})

        response = self.client.get(self.base + 'file/', {'path': '../app.json'})

        self.assertEqual(response.status_code, 400)
        self.assertEqual(response.data['code'], 'outside_repository')

    def test_should_not_read_an_app_the_chat_does_not_work_on(self) -> None:
        other = self._chat(self.admin)

        response = self.client.get(f'/api/project-sessions/{other.pk}/apps/{self.app.pk}/entries/')

        self.assertEqual(response.status_code, 404)

    def test_should_refuse_someone_who_can_no_longer_change_the_app(self) -> None:
        member = make_user('reader@example.com')
        ProjectMembership.objects.create(project=self.project, user=member)
        chat = self._chat(member, app=self.app)
        self.client.force_authenticate(member)

        response = self.client.get(f'/api/project-sessions/{chat.pk}/apps/{self.app.pk}/entries/')

        self.assertEqual(response.status_code, 403)
