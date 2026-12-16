"""Review comments on lines of the change: written by anyone on the project, kept on the ticket, moved on until
resolved."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import ProjectMembership
from apps.users.models import CustomUser

from apps.sprints.models import CodeNote, DesignNoteState, TaskStatus
from apps.sprints.services.__tests__._factories import seed_teammate_task


class CodeNotesApiTests(APITestCase):
    def setUp(self) -> None:
        self.owner, self.project, self.task = seed_teammate_task()
        self.member = CustomUser.objects.create_user(email='m@example.com', password='x', first_name='Mo')
        ProjectMembership.objects.create(project=self.project, user=self.member)
        self.client.force_authenticate(self.member)
        self.url = f'/api/tasks/{self.task.pk}/code-review/notes/'

    def write(self, **body):
        return self.client.post(self.url, {
            'path': 'src/api.py', 'start_line': 4, 'end_line': 6, 'quote': 'def get():\n    pass',
            'text': 'This swallows the error.', **body,
        }, format='json')

    def move(self, note_id, state: str):
        return self.client.post(f'{self.url}{note_id}/state/', {'state': state}, format='json')

    def test_should_let_a_member_who_is_not_the_owner_comment(self) -> None:
        response = self.write()

        self.assertEqual(response.status_code, 200, response.content)
        [note] = response.data['notes']
        self.assertEqual(
            [note['path'], note['start_line'], note['end_line'], note['side'], note['state'], note['author']['id'], note['can_move']],
            ['src/api.py', 4, 6, 'new', 'open', self.member.pk, True],
        )
        self.assertEqual(len(self.client.get(f'/api/tasks/{self.task.pk}/code-review/').data['notes']), 1)

    def test_should_refuse_someone_off_the_project(self) -> None:
        self.client.force_authenticate(CustomUser.objects.create_user(email='s@example.com', password='x', first_name='S'))

        self.assertIn(self.write().status_code, (403, 404))
        self.assertFalse(CodeNote.objects.exists())

    def test_should_refuse_a_comment_with_nothing_in_it_or_lines_backwards(self) -> None:
        self.assertEqual(self.write(text='  ').status_code, 400)
        self.assertEqual(self.write(start_line=9, end_line=3).status_code, 400)
        self.assertFalse(CodeNote.objects.exists())

    def test_should_let_the_author_and_the_owner_move_it_but_not_another_member(self) -> None:
        note_id = self.write().data['notes'][0]['id']
        other = CustomUser.objects.create_user(email='o@example.com', password='x', first_name='O')
        ProjectMembership.objects.create(project=self.project, user=other)

        self.client.force_authenticate(other)
        self.assertFalse(self.client.get(f'/api/tasks/{self.task.pk}/code-review/').data['notes'][0]['can_move'])
        self.assertEqual(self.move(note_id, 'resolved').status_code, 403)

        self.client.force_authenticate(self.owner)
        self.assertEqual(self.move(note_id, 'resolved').data['notes'][0]['state'], 'resolved')
        self.client.force_authenticate(self.member)
        self.assertEqual(self.move(note_id, 'open').data['notes'][0]['state'], 'open')

    def test_should_leave_addressed_to_the_teammate(self) -> None:
        note_id = self.write().data['notes'][0]['id']

        self.assertEqual(self.move(note_id, 'addressed').status_code, 400)
        self.assertEqual(CodeNote.objects.get().state, DesignNoteState.OPEN)

    def test_should_keep_the_comments_as_they_stand_once_the_ticket_closes(self) -> None:
        type(self.task).objects.filter(pk=self.task.pk).update(status=TaskStatus.DONE)

        self.assertEqual(self.write().status_code, 400)
