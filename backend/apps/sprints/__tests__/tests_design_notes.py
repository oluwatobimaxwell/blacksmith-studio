"""Design review's notes: written by the reviewer, kept on the ticket, and moved on until resolved."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.users.models import CustomUser

from apps.sprints.models import DesignNote, DesignNoteState, TaskDomain, TaskStatus
from apps.sprints.services.__tests__._factories import seed_teammate_task


class DesignNotesApiTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()
        type(self.project).objects.filter(pk=self.project.pk).update(design_review_enabled=True)
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.FRONTEND)
        self.task.refresh_from_db()
        self.client.force_authenticate(self.user)
        self.url = f'/api/tasks/{self.task.pk}/design-review/notes/'

    def write(self, **body):
        return self.client.post(self.url, {'text': 'The button sits too close to the field.', **body}, format='json')

    def move(self, note_id, state: str):
        return self.client.post(f'{self.url}{note_id}/state/', {'state': state}, format='json')

    def test_should_keep_the_note_with_its_page_and_width_in_the_review_state(self) -> None:
        response = self.write(page_url='https://staging.example.com/login', width='phone')

        self.assertEqual(response.status_code, 200, response.content)
        [note] = response.data['notes']
        self.assertEqual(
            [note['text'], note['page_url'], note['width'], note['state'], note['author']['id']],
            ['The button sits too close to the field.', 'https://staging.example.com/login', 'phone', 'open', self.user.pk],
        )
        self.assertEqual(len(self.client.get(f'/api/tasks/{self.task.pk}/design-review/').data['notes']), 1)

    def test_should_refuse_a_note_with_nothing_in_it(self) -> None:
        response = self.write(text='   ')

        self.assertEqual(response.status_code, 400)
        self.assertFalse(DesignNote.objects.exists())

    def test_should_refuse_a_note_on_a_ticket_without_design_review(self) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(domain=TaskDomain.BACKEND)

        response = self.write()

        self.assertEqual(response.status_code, 400)
        self.assertIn('does not go through design review', str(response.data))

    def test_should_let_only_a_reviewer_write_one(self) -> None:
        stranger = CustomUser.objects.create_user(email='s@example.com', password='x', first_name='S')
        self.client.force_authenticate(stranger)

        self.assertIn(self.write().status_code, (403, 404))
        self.assertFalse(DesignNote.objects.exists())

    def test_should_let_the_reviewer_resolve_and_reopen_a_note(self) -> None:
        note_id = self.write().data['notes'][0]['id']

        resolved = self.move(note_id, 'resolved')
        self.assertEqual(resolved.data['notes'][0]['state'], 'resolved')
        self.assertEqual(resolved.data['notes'][0]['moved_by']['id'], self.user.pk)

        self.assertEqual(self.move(note_id, 'open').data['notes'][0]['state'], 'open')

    def test_should_leave_addressed_to_the_teammate(self) -> None:
        note_id = self.write().data['notes'][0]['id']

        response = self.move(note_id, 'addressed')

        self.assertEqual(response.status_code, 400)
        self.assertEqual(DesignNote.objects.get().state, DesignNoteState.OPEN)

    def test_should_keep_the_notes_as_they_stand_once_the_ticket_closes(self) -> None:
        note_id = self.write().data['notes'][0]['id']
        type(self.task).objects.filter(pk=self.task.pk).update(status=TaskStatus.DONE)

        self.assertIn(self.move(note_id, 'resolved').status_code, (400, 403))
        self.assertEqual(DesignNote.objects.get().state, DesignNoteState.OPEN)
