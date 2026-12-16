"""Evidence of a tested case: uploaded straight to the bucket, attached with
the mark once checked, and kept in the case's history. Proof is optional,
on a pass as on a failure."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.enums import UploadPurpose, UploadState
from apps.uploads.models import Upload

from apps.sprints.models import QaCaseResult, QaEvidence
from apps.sprints.services.__tests__._factories import seed_teammate_task, seed_user
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService

#: On local disk, whatever the environment stores in: a test must not reach a bucket.
LOCAL = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


@override_settings(STORAGES=LOCAL)
class QaEvidenceTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        self.case = QaChecklistService().add(self.task, title='Saves the draft')
        self.bucket = FakeBucket()
        patcher = patch('apps.uploads.services.upload_attach.Bucket', return_value=self.bucket)
        patcher.start()
        self.addCleanup(patcher.stop)
        self.client.force_authenticate(self.user)

    def _uploaded(self, name: str = 'broken.png', *, arrived: bool = True, owner_id: str | None = None) -> Upload:
        upload = Upload.objects.create(
            user=self.user, purpose=UploadPurpose.QA_EVIDENCE, owner_id=owner_id or str(self.case.pk),
            key=f'qa_evidence/p/{name}', name=name, content_type='image/png', size=10,
            expires_at=timezone.now() + timedelta(days=1),
        )
        if arrived:
            self.bucket.arrive(upload.key, size=10, content_type='image/png')
        return upload

    def _mark(self, result: str, note: str = '', uploads=()):
        return self.client.post(
            f'/api/tasks/{self.task.pk}/qa/cases/{self.case.pk}/mark/',
            {'result': result, 'note': note, 'upload_ids': [str(upload.pk) for upload in uploads]},
            format='json',
        )

    def _pass(self, name: str = 'works.png'):
        return self._mark(QaCaseResult.PASSED, uploads=[self._uploaded(name)])

    def test_should_attach_what_was_uploaded_for_the_case(self) -> None:
        upload = self._uploaded()

        response = self._mark(QaCaseResult.FAILED, 'Nothing saved.', [upload])

        self.assertEqual(response.status_code, 200, response.data)
        [evidence] = response.data['evidence']
        self.assertEqual((evidence['original_name'], evidence['content_type']), ('broken.png', 'image/png'))
        self.assertEqual(QaEvidence.objects.get().file.name, upload.key)
        self.assertEqual(Upload.objects.get().state, UploadState.ATTACHED)

    def test_should_add_to_the_evidence_when_marked_failed_again(self) -> None:
        self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded('a.png')])
        response = self._mark(QaCaseResult.FAILED, 'Still nothing.', [self._uploaded('b.png')])

        self.assertEqual([item['original_name'] for item in response.data['evidence']], ['a.png', 'b.png'])

    def test_should_keep_a_file_with_a_long_name(self) -> None:
        name = 'Screenshot 2026-11-12 at 14.53.49 showing the whole checkout page.png'
        upload = self._uploaded(name.replace(' ', '_'))
        upload.key = f'qa_evidence/{self.task.pk}/{upload.pk}/{name.replace(" ", "_")}'
        upload.save(update_fields=['key'])
        self.bucket.arrive(upload.key, size=10, content_type='image/png')

        response = self._mark(QaCaseResult.PASSED, uploads=[upload])

        self.assertEqual(response.status_code, 200, response.data)
        self.assertGreater(len(QaEvidence.objects.get().file.name), 100)

    def test_should_refuse_a_file_that_never_reached_the_bucket(self) -> None:
        response = self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded(arrived=False)])

        self.assertEqual(response.status_code, 400)
        self.assertIn('did not finish uploading', response.data['detail'])
        self.case.refresh_from_db()
        self.assertEqual(self.case.result, QaCaseResult.UNTESTED)

    def test_should_refuse_an_upload_made_for_another_case(self) -> None:
        response = self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded(owner_id='another')])

        self.assertEqual(response.status_code, 400)
        self.assertFalse(QaEvidence.objects.exists())

    def test_should_refuse_someone_elses_upload(self) -> None:
        upload = self._uploaded()
        upload.user = seed_user('other@example.com')
        upload.save(update_fields=['user'])

        self.assertEqual(self._mark(QaCaseResult.FAILED, 'Nothing saved.', [upload]).status_code, 400)

    def test_should_pass_a_case_without_proof(self) -> None:
        response = self._mark(QaCaseResult.PASSED)

        self.assertEqual((response.status_code, response.data['result']), (200, 'passed'))

    def test_should_take_proof_with_a_pass_when_given(self) -> None:
        response = self._pass('works.png')

        self.assertEqual([item['original_name'] for item in response.data['evidence']], ['works.png'])

    def test_should_keep_the_evidence_in_the_history_once_the_case_passes(self) -> None:
        self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded()])

        response = self._pass('works.png')

        self.assertEqual([item['original_name'] for item in response.data['evidence']], ['works.png'])
        passed, failed = response.data['marks']
        self.assertEqual(
            (passed['result'], [item['original_name'] for item in passed['evidence']]), ('passed', ['works.png']),
        )
        self.assertEqual([item['original_name'] for item in failed['evidence']], ['broken.png'])
        self.assertTrue(Upload.objects.exists())

    def test_should_not_take_back_a_file_from_an_earlier_failure(self) -> None:
        self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded('a.png')])
        self._pass()
        self._mark(QaCaseResult.FAILED, 'Broke again.', [self._uploaded('b.png')])
        earlier = self.case.evidence.get(original_name='a.png')

        response = self.client.delete(f'/api/tasks/{self.task.pk}/qa/cases/{self.case.pk}/evidence/{earlier.pk}/')

        self.assertEqual(response.status_code, 404)
        self.assertTrue(QaEvidence.objects.filter(pk=earlier.pk).exists())

    def test_should_take_one_file_back_off_a_failed_case(self) -> None:
        self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded('a.png'), self._uploaded('b.png')])
        first = self.case.evidence.get(original_name='a.png')

        response = self.client.delete(f'/api/tasks/{self.task.pk}/qa/cases/{self.case.pk}/evidence/{first.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual([item['original_name'] for item in response.data['evidence']], ['b.png'])

    def test_should_show_the_evidence_on_the_checklist(self) -> None:
        self._mark(QaCaseResult.FAILED, 'Nothing saved.', [self._uploaded()])

        response = self.client.get(f'/api/tasks/{self.task.pk}/qa/')

        self.assertEqual(len(response.data['cases'][0]['evidence']), 1)
