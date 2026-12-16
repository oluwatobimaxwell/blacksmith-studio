"""HTTP + model tests for project notes."""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.projects.models import (
    Archetype,
    NoteIntent,
    NoteState,
    Project,
    ProjectNote,
    SetupPath,
    Specialization,
)
from apps.users.models import CustomUser


_URL = '/api/projects/notes/'


def _seed():
    user = CustomUser.objects.create_user(
        email='owner@example.com', password='x', first_name='O',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


class NoteCaptureTests(APITestCase):
    def test_post_creates_note_scoped_to_caller(self) -> None:
        user, project = _seed()
        self.client.force_authenticate(user)
        r = self.client.post(_URL, {
            'project_id': str(project.id),
            'body': 'The controller is doing too much.',
            'intent': NoteIntent.REFACTOR,
        }, format='json')
        self.assertEqual(r.status_code, 201)
        body = r.json()
        self.assertEqual(body['body'], 'The controller is doing too much.')
        self.assertEqual(body['intent'], 'refactor')
        # Server-managed fields land at their defaults.
        self.assertEqual(body['state'], NoteState.CAPTURED)
        self.assertEqual(body['source'], 'ui')
        self.assertIsNone(body['task'])
        self.assertIsNone(body['addressed_at'])

    def test_post_without_project_id_400(self) -> None:
        user, _ = _seed()
        self.client.force_authenticate(user)
        r = self.client.post(_URL, {'body': 'x'}, format='json')
        self.assertEqual(r.status_code, 400)

    def test_post_with_other_users_project_404(self) -> None:
        owner, project = _seed()
        outsider = CustomUser.objects.create_user(
            email='outsider@x.io', password='x', first_name='O',
        )
        self.client.force_authenticate(outsider)
        r = self.client.post(_URL, {
            'project_id': str(project.id),
            'body': 'x',
        }, format='json')
        self.assertEqual(r.status_code, 404)

    def test_intent_optional(self) -> None:
        user, project = _seed()
        self.client.force_authenticate(user)
        r = self.client.post(_URL, {
            'project_id': str(project.id),
            'body': 'No intent here',
        }, format='json')
        self.assertEqual(r.status_code, 201)
        self.assertEqual(r.json()['intent'], '')


class NoteListTests(APITestCase):
    def test_list_requires_project_id(self) -> None:
        user, _ = _seed()
        self.client.force_authenticate(user)
        r = self.client.get(_URL)
        self.assertEqual(r.status_code, 400)

    def test_list_returns_only_callers_project_notes(self) -> None:
        owner, project = _seed()
        outsider = CustomUser.objects.create_user(
            email='outsider@x.io', password='x', first_name='O',
        )
        other_project = Project.objects.create(
            user=outsider, name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        ProjectNote.objects.create(project=project, body='mine')
        ProjectNote.objects.create(project=other_project, body='not mine')

        self.client.force_authenticate(owner)
        r = self.client.get(_URL, {'project_id': str(project.id)})
        self.assertEqual(r.status_code, 200)
        rows = r.json()['results']
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['body'], 'mine')

    def test_list_state_filter(self) -> None:
        user, project = _seed()
        ProjectNote.objects.create(project=project, body='a')
        ProjectNote.objects.create(
            project=project, body='b', state=NoteState.ADDRESSED,
        )
        self.client.force_authenticate(user)
        r = self.client.get(_URL, {
            'project_id': str(project.id),
            'state': NoteState.ADDRESSED,
        })
        self.assertEqual(r.status_code, 200)
        rows = r.json()['results']
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]['body'], 'b')


class NoteAuthorVisibilityTests(APITestCase):
    """Notes are shared across the whole team: any active member sees
    every note in the project regardless of who wrote it, and each note
    carries its author's display identity."""

    def setUp(self) -> None:
        from apps.projects.models import ProjectMembership

        self.owner, self.project = _seed()
        self.teammate = CustomUser.objects.create_user(
            email='teammate@example.com', password='x', first_name='Mate',
        )
        ProjectMembership.objects.create(
            project=self.project, user=self.teammate,
            specialization=Specialization.BACKEND,
        )

    def test_member_sees_a_teammates_note(self) -> None:
        ProjectNote.objects.create(
            project=self.project, body="owner's note",
            created_by_user=self.owner,
        )
        # The teammate (a different author) still sees it.
        self.client.force_authenticate(self.teammate)
        r = self.client.get(_URL, {'project_id': str(self.project.id)})
        self.assertEqual(r.status_code, 200)
        bodies = [row['body'] for row in r.json()['results']]
        self.assertIn("owner's note", bodies)

    def test_note_carries_author_identity(self) -> None:
        ProjectNote.objects.create(
            project=self.project, body='who wrote this?',
            created_by_user=self.owner,
        )
        self.client.force_authenticate(self.teammate)
        r = self.client.get(_URL, {'project_id': str(self.project.id)})
        row = r.json()['results'][0]
        self.assertEqual(row['created_by_user'], self.owner.id)
        self.assertIsNotNone(row['created_by'])
        self.assertEqual(row['created_by']['id'], self.owner.id)
        self.assertTrue(row['created_by']['name'])

    def test_agent_sourced_note_has_null_author(self) -> None:
        ProjectNote.objects.create(project=self.project, body='no author')
        self.client.force_authenticate(self.teammate)
        r = self.client.get(_URL, {'project_id': str(self.project.id)})
        row = r.json()['results'][0]
        self.assertIsNone(row['created_by_user'])
        self.assertIsNone(row['created_by'])


class NoteMutationTests(APITestCase):
    def test_patch_can_edit_body_and_intent(self) -> None:
        user, project = _seed()
        note = ProjectNote.objects.create(project=project, body='old')
        self.client.force_authenticate(user)
        r = self.client.patch(
            f'{_URL}{note.id}/',
            {'body': 'new', 'intent': NoteIntent.BUG},
            format='json',
        )
        self.assertEqual(r.status_code, 200)
        note.refresh_from_db()
        self.assertEqual(note.body, 'new')
        self.assertEqual(note.intent, NoteIntent.BUG)

    def test_patch_cannot_override_server_managed_state(self) -> None:
        user, project = _seed()
        note = ProjectNote.objects.create(project=project, body='x')
        self.client.force_authenticate(user)
        # state is read-only — attempts are silently ignored, not 400'd.
        r = self.client.patch(
            f'{_URL}{note.id}/',
            {'state': NoteState.ADDRESSED},
            format='json',
        )
        self.assertEqual(r.status_code, 200)
        note.refresh_from_db()
        self.assertEqual(note.state, NoteState.CAPTURED)

    def test_delete_removes_note(self) -> None:
        user, project = _seed()
        note = ProjectNote.objects.create(project=project, body='x')
        self.client.force_authenticate(user)
        r = self.client.delete(f'{_URL}{note.id}/')
        self.assertEqual(r.status_code, 204)
        self.assertFalse(ProjectNote.objects.filter(id=note.id).exists())

    def test_outsider_cannot_touch_others_note(self) -> None:
        owner, project = _seed()
        outsider = CustomUser.objects.create_user(
            email='outsider@x.io', password='x', first_name='O',
        )
        note = ProjectNote.objects.create(project=project, body='x')
        self.client.force_authenticate(outsider)
        self.assertEqual(self.client.delete(f'{_URL}{note.id}/').status_code, 404)
        self.assertEqual(
            self.client.patch(
                f'{_URL}{note.id}/', {'body': 'hijacked'}, format='json',
            ).status_code,
            404,
        )


class NoteResolvedFilterTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(self.user)
        self.captured = ProjectNote.objects.create(
            project=self.project, body='captured note',
            state=NoteState.CAPTURED,
        )
        self.in_brief = ProjectNote.objects.create(
            project=self.project, body='in-brief note',
            state=NoteState.IN_BRIEF,
        )
        self.in_task = ProjectNote.objects.create(
            project=self.project, body='in-task note',
            state=NoteState.IN_TASK,
        )
        self.addressed = ProjectNote.objects.create(
            project=self.project, body='addressed note',
            state=NoteState.ADDRESSED,
        )

    def _bodies(self, params: str) -> set[str]:
        r = self.client.get(
            f'{_URL}?project_id={self.project.id}{params}',
        )
        self.assertEqual(r.status_code, 200, r.content)
        return {row['body'] for row in r.data['results']}

    def test_should_return_only_addressed_when_resolved_true(self) -> None:
        self.assertEqual(
            self._bodies('&resolved=true'), {'addressed note'},
        )

    def test_should_return_non_addressed_when_resolved_false(self) -> None:
        self.assertEqual(
            self._bodies('&resolved=false'),
            {'captured note', 'in-brief note', 'in-task note'},
        )

    def test_should_return_everything_when_resolved_omitted(self) -> None:
        self.assertEqual(
            self._bodies(''),
            {
                'captured note', 'in-brief note',
                'in-task note', 'addressed note',
            },
        )

    def test_should_400_on_unknown_resolved_value(self) -> None:
        r = self.client.get(
            f'{_URL}?project_id={self.project.id}&resolved=maybe',
        )
        self.assertEqual(r.status_code, 400)


class NoteCountsTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(self.user)

    def _counts(self) -> dict:
        r = self.client.get(
            f'{_URL}counts/?project_id={self.project.id}',
        )
        self.assertEqual(r.status_code, 200, r.content)
        return r.data

    def test_should_return_zero_zero_when_no_notes(self) -> None:
        self.assertEqual(self._counts(), {'unresolved': 0, 'resolved': 0})

    def test_should_split_by_addressed_state(self) -> None:
        ProjectNote.objects.create(
            project=self.project, body='x', state=NoteState.CAPTURED,
        )
        ProjectNote.objects.create(
            project=self.project, body='y', state=NoteState.IN_TASK,
        )
        ProjectNote.objects.create(
            project=self.project, body='z', state=NoteState.ADDRESSED,
        )
        self.assertEqual(self._counts(), {'unresolved': 2, 'resolved': 1})

    def test_should_require_project_id(self) -> None:
        r = self.client.get(f'{_URL}counts/')
        self.assertEqual(r.status_code, 400)

    def test_should_scope_to_owner(self) -> None:
        outsider = CustomUser.objects.create_user(
            email='outsider@x.io', password='x', first_name='O',
        )
        ProjectNote.objects.create(
            project=self.project, body='x', state=NoteState.CAPTURED,
        )
        self.client.force_authenticate(outsider)
        r = self.client.get(
            f'{_URL}counts/?project_id={self.project.id}',
        )
        self.assertEqual(r.status_code, 200)
        # Outsider sees no rows scoped to them.
        self.assertEqual(r.data, {'unresolved': 0, 'resolved': 0})


class NoteResolutionTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed()
        self.client.force_authenticate(self.user)
        self.note = ProjectNote.objects.create(
            project=self.project,
            body='Auth flow doubles the token exchange.',
            created_by_user=self.user,
        )

    def _url(self, action: str) -> str:
        return f'{_URL}{self.note.id}/{action}/'

    def test_resolve_flips_state_and_stamps_addressed_at(self) -> None:
        r = self.client.post(self._url('resolve'))
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['state'], NoteState.ADDRESSED)
        self.assertIsNotNone(r.data['addressed_at'])
        self.assertIsNone(r.data['addressed_pr_number'])
        self.note.refresh_from_db()
        self.assertEqual(self.note.state, NoteState.ADDRESSED)

    def test_resolve_is_idempotent(self) -> None:
        # Fire twice — same terminal state, no error.
        self.client.post(self._url('resolve'))
        first_stamp = self.note.__class__.objects.get(pk=self.note.pk).addressed_at
        r = self.client.post(self._url('resolve'))
        self.assertEqual(r.status_code, 200)
        # Second call is a no-op: the stamp shouldn't move.
        self.note.refresh_from_db()
        self.assertEqual(self.note.addressed_at, first_stamp)

    def test_reopen_reverts_manually_resolved_note_to_captured(self) -> None:
        self.client.post(self._url('resolve'))
        r = self.client.post(self._url('reopen'))
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['state'], NoteState.CAPTURED)
        self.assertIsNone(r.data['addressed_at'])
        self.note.refresh_from_db()
        self.assertEqual(self.note.state, NoteState.CAPTURED)

    def test_reopen_reverts_to_in_task_when_task_still_linked(self) -> None:
        # A note with a live task link belongs in the sprint queue,
        # not back at the capture inbox.
        from datetime import date, timedelta
        from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus

        today = date.today()
        sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='S1',
            status=SprintStatus.ACTIVE,
            start_date=today, end_date=today + timedelta(days=14),
        )
        task = Task.objects.create(
            sprint=sprint, title='Fix auth', code='ATL-1',
            status=TaskStatus.TODO,
        )
        self.note.task = task
        self.note.state = NoteState.IN_TASK
        self.note.save(update_fields=['task', 'state'])
        self.client.post(self._url('resolve'))
        r = self.client.post(self._url('reopen'))
        self.assertEqual(r.status_code, 200, r.content)
        self.assertEqual(r.data['state'], NoteState.IN_TASK)

    def test_reopen_refuses_pr_driven_resolution(self) -> None:
        # PR-driven closure carries a pr number; a manual reopen would
        # silently overwrite audit truth.
        from django.utils import timezone
        self.note.state = NoteState.ADDRESSED
        self.note.addressed_at = timezone.now()
        self.note.addressed_pr_number = 42
        self.note.save(update_fields=[
            'state', 'addressed_at', 'addressed_pr_number',
        ])
        r = self.client.post(self._url('reopen'))
        self.assertEqual(r.status_code, 400)
        self.assertIn('PR', r.data['detail'])
        self.note.refresh_from_db()
        self.assertEqual(self.note.state, NoteState.ADDRESSED)
        self.assertEqual(self.note.addressed_pr_number, 42)

    def test_reopen_is_idempotent_when_note_not_resolved(self) -> None:
        # Reopening a captured note is a no-op — the FE can send it
        # blindly without a client-side state read.
        r = self.client.post(self._url('reopen'))
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data['state'], NoteState.CAPTURED)

    def test_non_member_gets_404(self) -> None:
        outsider = CustomUser.objects.create_user(
            email='outsider@x.io', password='x', first_name='X',
        )
        self.client.force_authenticate(outsider)
        r = self.client.post(self._url('resolve'))
        self.assertEqual(r.status_code, 404)
