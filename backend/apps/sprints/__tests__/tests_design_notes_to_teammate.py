"""Design notes passed on to the teammate, a replaced picture let go, and a change sent to the open tabs."""

from __future__ import annotations

from unittest import mock

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.sprints.models import DesignNote, Task, TaskDomain, TaskMessage, TaskMessageAttachment
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.checks.design_note_service import DesignNoteService

DISPATCH = 'apps.sprints.services.runs.task_run_service.TaskRunService.dispatch'
LOCAL = {
    'default': {'BACKEND': 'django.core.files.storage.FileSystemStorage'},
    'staticfiles': {'BACKEND': 'django.contrib.staticfiles.storage.StaticFilesStorage'},
}


@override_settings(STORAGES=LOCAL)
class DesignNotesToTeammateTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self.task.refresh_from_db()
        self.client.force_authenticate(user=self.user)
        self.drawn = DesignNote.objects.create(
            task=self.task, text='Cut off.', picture_source='design_review/t/shot.png', picture='design_review/t/drawn.png',
        )
        self.words = DesignNote.objects.create(task=self.task, text='Too tight.')

    def post(self, note_ids):
        with mock.patch('apps.realtime_v2.RealtimeBus'), mock.patch(DISPATCH), self.captureOnCommitCallbacks(execute=True):
            return self.client.post(
                f'/api/tasks/{self.task.pk}/messages/',
                {'body': 'Design notes to fix.', 'design_note_ids': [str(note_id) for note_id in note_ids]},
                format='json',
            )

    def test_should_send_each_notes_picture_with_the_message(self) -> None:
        response = self.post([self.drawn.pk, self.words.pk])

        self.assertEqual(response.status_code, 201, response.content)
        [attachment] = TaskMessage.objects.get().attachments.all()
        self.assertEqual(
            [attachment.file.name, attachment.original_name, attachment.content_type],
            ['design_review/t/drawn.png', DesignNoteService.picture_name(self.drawn), 'image/png'],
        )

    def test_should_refuse_a_note_from_another_ticket(self) -> None:
        other = Task.objects.create(sprint=self.task.sprint, title='Another ticket')
        stranger = DesignNote.objects.create(task=other, text='Elsewhere.')

        response = self.post([stranger.pk])

        self.assertEqual(response.status_code, 400)
        self.assertFalse(TaskMessage.objects.exists())

    def test_should_let_a_replaced_picture_go_unless_a_message_shows_it(self) -> None:
        service = DesignNoteService()
        with mock.patch('apps.sprints.services.checks.design_note_service.default_storage') as storage:
            service._forget('design_review/t/drawn.png', keep='design_review/t/shot.png')
        storage.delete.assert_called_once_with('design_review/t/drawn.png')

        self.post([self.drawn.pk])
        with mock.patch('apps.sprints.services.checks.design_note_service.default_storage') as storage:
            service._forget('design_review/t/drawn.png', keep='design_review/t/shot.png')
            service._forget('design_review/t/shot.png', keep='design_review/t/shot.png')
        storage.delete.assert_not_called()

    def test_should_tell_the_open_tabs_a_note_moved(self) -> None:
        with mock.patch('apps.realtime_v2.RealtimeBus') as bus, self.captureOnCommitCallbacks(execute=True):
            DesignNoteService().move_as_teammate(self.words, state='addressed')

        bus.task_live.publish.assert_called_once_with(self.project.pk, 'design_review', task_id=str(self.task.pk))
        self.assertFalse(TaskMessageAttachment.objects.exists())
