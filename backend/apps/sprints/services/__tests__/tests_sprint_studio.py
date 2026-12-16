"""The sprint plan's drafts: opened, committed onto the board, or discarded."""

from __future__ import annotations

from unittest import mock

from rest_framework.exceptions import PermissionDenied

from apps.projects.models import NoteState, ProjectMembership, ProjectNote
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, TaskStatus
from apps.sprints.services.exceptions import SprintStudioError
from apps.sprints.services.sprint_studio import PlannedTask
from apps.sprints.services.__tests__._factories import actor_for, seed_sprint
from apps.sprints.services.__tests__._studio_case import StudioCase


class OpenTests(StudioCase):
    def test_should_open_a_draft_numbered_after_the_last_sprint(self) -> None:
        seed_sprint(self.project, number=3)

        draft = self.draft()

        self.assertEqual((draft.status, draft.number, draft.name), (SprintStatus.DRAFT, 4, 'Sprint 4'))
        self.assertFalse(draft.awaiting_acceptance)
        self.assertEqual(draft.start_date.weekday(), 0)
        self.assertEqual((draft.end_date - draft.start_date).days, 14)


class CommitTests(StudioCase):
    def test_should_put_the_tasks_on_the_board(self) -> None:
        committed = self.studio.commit(actor=self.actor, sprint=self.planned())

        self.assertEqual(committed.status, SprintStatus.PLANNED)
        self.assertEqual(list(committed.tasks.values_list('status', flat=True)), [TaskStatus.TODO])

    def test_should_commit_whatever_the_workspace_standing(self) -> None:
        # A plan doesn't define sprints, so an ended trial doesn't stop one.
        from apps.billing.exceptions import WorkspaceExpired

        draft = self.planned()

        with mock.patch(
            'apps.billing.services.WorkspaceStanding.refusal', WorkspaceExpired(plan_slug='trial'),
        ):
            sprint = self.studio.commit(actor=self.actor, sprint=draft)

        self.assertEqual(sprint.status, SprintStatus.PLANNED)

    def test_should_refuse_a_draft_with_no_goal(self) -> None:
        draft = self.save(self.draft(), PlannedTask(key='a', title='Sign-in form'), goal='')

        with self.assertRaisesMessage(SprintStudioError, 'Give the sprint a goal before committing it.'):
            self.studio.commit(actor=self.actor, sprint=draft)

    def test_should_refuse_a_draft_with_no_tasks(self) -> None:
        draft = self.save(self.draft())

        with self.assertRaisesMessage(SprintStudioError, 'Add at least one task before committing the sprint.'):
            self.studio.commit(actor=self.actor, sprint=draft)

    def test_should_refuse_a_member_who_cannot_manage_the_project(self) -> None:
        member = CustomUser.objects.create_user(email='kofi@example.com', password='x', first_name='Kofi')
        ProjectMembership.objects.create(project=self.project, user=member)

        with self.assertRaises(PermissionDenied):
            self.studio.commit(actor=actor_for(member), sprint=self.planned())


class DiscardTests(StudioCase):
    def test_should_delete_the_draft_and_free_its_notes(self) -> None:
        draft = self.planned()
        note = ProjectNote.objects.create(project=self.project, body='Logins time out', sprint=draft, state=NoteState.IN_BRIEF)

        self.studio.discard(actor=self.actor, sprint=draft)

        note.refresh_from_db()
        self.assertFalse(Sprint.objects.filter(pk=draft.pk).exists())
        self.assertEqual((note.sprint_id, note.state), (None, NoteState.CAPTURED))
