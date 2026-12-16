"""A ticket's design review: whether it needs one, the verdicts, and the gate on closing it."""

from __future__ import annotations

from datetime import timedelta
from unittest.mock import patch

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.uploads.__tests__.fakes import FakeBucket
from apps.uploads.enums import UploadPurpose
from apps.uploads.models import Upload

from apps.sprints.models import TaskDomain, TaskStatus
from apps.sprints.services import TaskMutationError
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.tasks.task_service import TaskService

LOCAL = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


@override_settings(STORAGES=LOCAL)
class DesignReviewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self.task.refresh_from_db()
        self.client.force_authenticate(self.user)
        self.url = f'/api/tasks/{self.task.pk}/design-review/'

    def _close(self):
        return TaskService().set_task_status(actor=actor_for(self.user), task=self.task, status=TaskStatus.DONE)

    def test_should_apply_to_a_ticket_that_changes_the_ui(self) -> None:
        self.assertTrue(DesignReviewService.applies(self.task))

    def test_should_skip_a_backend_ticket_unless_somebody_says_it_needs_one(self) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.BACKEND)
        self.task.refresh_from_db()
        self.assertFalse(DesignReviewService.applies(self.task))

        DesignReviewService().set_needed(self.task, True)

        self.assertTrue(DesignReviewService.applies(self.task))

    def test_should_skip_every_ticket_on_a_project_without_design_review(self) -> None:
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=False)
        self.task.refresh_from_db()

        self.assertFalse(DesignReviewService.applies(self.task))

    def test_should_hold_the_ticket_open_until_the_design_is_approved(self) -> None:
        with self.assertRaisesMessage(TaskMutationError, 'Get the design reviewed and approved'):
            self._close()

        self.client.post(f'{self.url}verdict/', {'result': 'approved'}, format='json')
        self.task.refresh_from_db()

        self.assertEqual(self.task.design_review_result, 'approved')

    def test_should_ask_what_to_change_and_hold_the_ticket_until_approved(self) -> None:
        refused = self.client.post(f'{self.url}verdict/', {'result': 'changes_requested'}, format='json')
        response = self.client.post(
            f'{self.url}verdict/', {'result': 'changes_requested', 'note': 'The button is too close to the edge.'},
            format='json',
        )

        self.assertEqual(refused.status_code, 400)
        self.assertEqual(response.data['result'], 'changes_requested')
        self.assertEqual(response.data['reviews'][0]['note'], 'The button is too close to the edge.')
        self.task.refresh_from_db()
        with self.assertRaisesMessage(TaskMutationError, 'asked for changes'):
            self._close()

    def test_should_keep_a_screenshot_with_the_verdict(self) -> None:
        bucket = FakeBucket()
        upload = Upload.objects.create(
            user=self.user, purpose=UploadPurpose.DESIGN_REVIEW, owner_id=str(self.task.pk),
            key=f'design_review/{self.task.pk}/spacing.png', name='spacing.png', content_type='image/png', size=10,
            expires_at=timezone.now() + timedelta(days=1),
        )
        bucket.arrive(upload.key, size=10, content_type='image/png')

        with patch('apps.uploads.services.upload_attach.Bucket', return_value=bucket):
            response = self.client.post(
                f'{self.url}verdict/', {'result': 'approved', 'upload_ids': [str(upload.pk)]}, format='json',
            )

        self.assertEqual([image['original_name'] for image in response.data['reviews'][0]['images']], ['spacing.png'])

    def test_should_say_on_the_ticket_whether_it_needs_one_and_how_it_went(self) -> None:
        self.client.post(f'{self.url}verdict/', {'result': 'approved'}, format='json')

        task = self.client.get(f'/api/tasks/{self.task.pk}/').data

        self.assertEqual((task['design_review_required'], task['design_review_result']), (True, 'approved'))
