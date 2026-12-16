"""A design note's screenshot: as pasted, with a drawing burned in, and drawn on again."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.enums import UploadPurpose
from apps.uploads.models import Upload

from apps.sprints.models import DesignNote, TaskDomain
from apps.sprints.services.__tests__._factories import seed_teammate_task

LOCAL = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}
DRAWING = {'width': 1200, 'height': 800, 'shapes': [{'id': 'a', 'kind': 'box', 'x': 10, 'y': 10, 'w': 80, 'h': 40, 'color': '#f00'}]}


@override_settings(STORAGES=LOCAL)
class DesignNotePictureTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self.task.refresh_from_db()
        self.client.force_authenticate(self.user)
        self.url = f'/api/tasks/{self.task.pk}/design-review/notes/'
        self.bucket = FakeBucket()

    def upload(self, name: str) -> Upload:
        upload = Upload.objects.create(
            user=self.user, purpose=UploadPurpose.DESIGN_REVIEW, owner_id=str(self.task.pk),
            key=f'design_review/{self.task.pk}/{name}', name=name, content_type='image/png', size=10,
            expires_at=timezone.now() + timedelta(days=1),
        )
        self.bucket.arrive(upload.key, size=10, content_type='image/png')
        return upload

    def post(self, url: str, body: dict):
        with patch('apps.uploads.services.upload_attach.Bucket', return_value=self.bucket):
            return self.client.post(url, body, format='json')

    def test_should_keep_the_screenshot_as_pasted_and_with_the_drawing(self) -> None:
        source, drawn = self.upload('shot.png'), self.upload('shot-drawn.png')

        response = self.post(self.url, {
            'text': 'Cut off.', 'source_upload_id': str(source.pk), 'picture_upload_id': str(drawn.pk), 'drawing': DRAWING,
        })

        self.assertEqual(response.status_code, 200, response.content)
        note = response.data['notes'][0]
        self.assertTrue(note['picture_url'].endswith('shot-drawn.png'))
        self.assertTrue(note['source_url'].endswith('shot.png'))
        self.assertEqual(note['drawing'], DRAWING)

    def test_should_show_the_screenshot_itself_when_nothing_was_drawn(self) -> None:
        source = self.upload('shot.png')

        note = self.post(self.url, {'text': 'Cut off.', 'source_upload_id': str(source.pk)}).data['notes'][0]

        self.assertTrue(note['picture_url'].endswith('shot.png'))
        self.assertEqual(note['drawing'], {})

    def test_should_refuse_a_drawing_without_its_screenshot_or_its_size(self) -> None:
        drawn = self.upload('shot-drawn.png')

        alone = self.post(self.url, {'text': 'x', 'picture_upload_id': str(drawn.pk), 'drawing': DRAWING})
        sizeless = self.post(self.url, {
            'text': 'x', 'source_upload_id': str(self.upload('a.png').pk), 'picture_upload_id': str(drawn.pk),
            'drawing': {'shapes': []},
        })

        self.assertEqual([alone.status_code, sizeless.status_code], [400, 400])
        self.assertFalse(DesignNote.objects.exists())

    def test_should_draw_on_the_screenshot_again(self) -> None:
        note_id = self.post(self.url, {'text': 'Cut off.', 'source_upload_id': str(self.upload('shot.png').pk)}).data['notes'][0]['id']
        redrawn = {**DRAWING, 'shapes': []}

        response = self.post(f'{self.url}{note_id}/drawing/', {
            'picture_upload_id': str(self.upload('again.png').pk), 'drawing': redrawn,
        })

        self.assertEqual(response.status_code, 200, response.content)
        note = response.data['notes'][0]
        self.assertTrue(note['picture_url'].endswith('again.png'))
        self.assertTrue(note['source_url'].endswith('shot.png'))
        self.assertEqual(note['drawing'], redrawn)

    def test_should_refuse_to_draw_on_a_note_without_a_screenshot(self) -> None:
        note_id = self.post(self.url, {'text': 'Words only.'}).data['notes'][0]['id']

        response = self.post(f'{self.url}{note_id}/drawing/', {'picture_upload_id': str(self.upload('x.png').pk), 'drawing': DRAWING})

        self.assertEqual(response.status_code, 400)
