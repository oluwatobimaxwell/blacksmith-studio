"""`POST /api/uploads/`: who may put which file where."""

from __future__ import annotations

from unittest.mock import patch

from rest_framework.test import APITestCase

from apps.sprints.models import TaskStatus
from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

from apps.uploads.models import Upload
from apps.uploads.__tests__.fakes import FakeBucket


class UploadGrantTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.case = QaChecklistService().add(self.task, title='Saves the draft')
        self.bucket = FakeBucket()
        patcher = patch('apps.uploads.services.upload_grants.Bucket', return_value=self.bucket)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.client.force_authenticate(self.user)

    def _grant(self, **over):
        body = {
            'purpose': 'qa_evidence', 'owner_id': str(self.case.pk),
            'name': 'broken screen.png', 'content_type': 'image/png', 'size': 1024, **over,
        }
        return self.client.post('/api/uploads/', body, format='json')

    def test_should_grant_the_owner_a_signed_put_for_their_test_case(self) -> None:
        response = self._grant()

        self.assertEqual(response.status_code, 201, response.data)
        upload = Upload.objects.get(pk=response.data['upload_id'])
        self.assertEqual(upload.key, f'qa_evidence/{self.project.pk}/{upload.pk}/broken_screen.png')
        self.assertEqual(response.data['put_url'], f'https://bucket.test/{upload.key}?signed')
        self.assertEqual(response.data['headers'], {'Content-Type': 'image/png'})

    def test_should_sign_the_type_without_its_parameters(self) -> None:
        response = self._grant(name='log.txt', content_type='text/plain; charset=utf-8')

        self.assertEqual(response.data['headers'], {'Content-Type': 'text/plain'})

    def test_should_refuse_someone_who_does_not_own_the_ticket(self) -> None:
        self.client.force_authenticate(seed_user('someone@example.com'))

        response = self._grant()

        self.assertEqual(response.status_code, 400)
        self.assertIn('ticket you own', response.data['detail'])
        self.assertFalse(Upload.objects.exists())

    def test_should_refuse_once_the_ticket_is_closed(self) -> None:
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        self.assertEqual(self._grant().status_code, 400)

    def test_should_refuse_a_file_the_purpose_does_not_take(self) -> None:
        response = self._grant(name='a.zip', content_type='application/zip')

        self.assertEqual(response.data['detail'], 'a.zip is not an image, a video, a PDF or a text file.')

    def test_should_refuse_a_file_too_large(self) -> None:
        response = self._grant(size=26 * 1024 * 1024)

        self.assertEqual(response.data['detail'], 'broken screen.png is larger than 25 MB.')

    def test_should_refuse_a_picture_for_the_teammate_too_large_and_take_another_file_that_size(self) -> None:
        chat = {'purpose': 'task_message', 'owner_id': str(self.task.pk), 'size': 11 * 1024 * 1024}

        picture = self._grant(**chat)
        log = self._grant(**chat, name='build.log', content_type='text/plain')

        self.assertEqual(
            picture.data['detail'],
            'broken screen.png is larger than 10 MB. Send a smaller picture, or a cropped one.',
        )
        self.assertEqual(log.status_code, 201, log.data)

    def test_should_refuse_a_purpose_nothing_takes_yet(self) -> None:
        response = self._grant(purpose='import', content_type='text/csv', name='a.csv')

        self.assertEqual(response.data['detail'], 'Files cannot be uploaded for this yet.')

    def test_should_refuse_a_test_case_that_does_not_exist(self) -> None:
        self.assertEqual(self._grant(owner_id='not-a-case').status_code, 400)

    def test_should_refuse_without_file_storage(self) -> None:
        self.bucket._configured = False

        response = self._grant()

        self.assertEqual(response.data['detail'], 'Files cannot be uploaded here: no file storage is set up.')

    def test_should_refuse_an_anonymous_request(self) -> None:
        self.client.force_authenticate(None)

        self.assertIn(self._grant().status_code, (401, 403))


class ServerUploadTests(APITestCase):
    """A file made on the server, such as an agent's screenshot of a ticket's preview: kept as an upload, and taken by
    a test case like a person's."""

    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.case = QaChecklistService().add(self.task, title='Saves the draft')
        self.bucket = FakeBucket()
        for where in ('apps.uploads.services.upload_grants.Bucket', 'apps.uploads.services.upload_attach.Bucket'):
            patcher = patch(where, return_value=self.bucket)
            patcher.start()
            self.addCleanup(patcher.stop)

    def keep(self) -> Upload:
        from apps.uploads.services import UploadGrants

        return UploadGrants().keep_bytes(
            user=self.user, purpose='preview_shot', owner_id=str(self.task.pk), name='preview.png',
            content_type='image/png', body=b'png',
        )

    def test_should_write_the_file_and_keep_it_as_an_upload_until_attached(self) -> None:
        upload = self.keep()

        self.assertEqual(upload.state, 'granted')
        self.assertEqual(self.bucket.bodies[upload.key], b'png')
        self.assertEqual(upload.size, 3)

    def test_should_keep_an_agents_screenshot_as_evidence_of_its_mark(self) -> None:
        upload = self.keep()

        case = QaChecklistService().mark(
            self.case, result='passed', agent_slug='farah', shot_ids=[upload.pk], shots_by=self.user,
            shots_for=str(self.task.pk),
        )

        self.assertEqual([item.file.name for item in case.current_evidence()], [upload.key])
        self.assertEqual(case.marked_by_agent_slug, 'farah')
