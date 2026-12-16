"""Service-level tests for the note pipeline introduced in Pass 3.

Covers the four small services that connect the apprentice's notes
to the planner, the task drafter, and the PR-merge webhook:

  * `NotesForPlannerService` — open-note filter (captured + in_brief).
  * `NotesPlanningTrackerService` — captured → in_brief flip.
  * `NotesLinkToTasksService` — task FK + → in_task flip, with cross-
    project guardrail.
  * `NotesAddressedByMergeService` — merged-PR → addressed flip.
"""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.projects.models import (
    Archetype,
    NoteIntent,
    NoteState,
    Project,
    ProjectNote,
    SetupPath,
    Specialization,
)
from apps.projects.services import (
    NotesAddressedByMergeService,
    NotesForPlannerService,
    NotesLinkToTasksService,
    NotesPlanningTrackerService,
)
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser


def _seed_project(email: str = 'a@example.com') -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='A',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _seed_task(project: Project, code: str = 'TST-001') -> Task:
    sprint = Sprint.objects.create(
        project=project, number=1, code='TST', name='S1',
        status=SprintStatus.ACTIVE,
        start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
    )
    return Task.objects.create(
        sprint=sprint, code=code, title='Ship the thing',
        status=TaskStatus.DRAFT,
    )


class NotesForPlannerServiceTests(TestCase):
    def test_returns_captured_and_in_brief_newest_first(self) -> None:
        _, project = _seed_project()
        # Older captured note
        older = ProjectNote.objects.create(
            project=project, body='older capture',
            state=NoteState.CAPTURED,
        )
        # In_brief still counts as open.
        in_brief = ProjectNote.objects.create(
            project=project, body='considered last cycle',
            state=NoteState.IN_BRIEF,
        )
        # Newer captured note (created last → first in result).
        newer = ProjectNote.objects.create(
            project=project, body='newer capture',
            state=NoteState.CAPTURED,
        )
        # Linked + addressed notes are NOT open.
        ProjectNote.objects.create(
            project=project, body='already linked',
            state=NoteState.IN_TASK,
        )
        ProjectNote.objects.create(
            project=project, body='already shipped',
            state=NoteState.ADDRESSED,
        )

        result = NotesForPlannerService.fetch(project)

        self.assertEqual(
            [n.id for n in result], [newer.id, in_brief.id, older.id],
        )

    def test_scopes_to_project(self) -> None:
        _, project_a = _seed_project('a@example.com')
        _, project_b = _seed_project('b@example.com')
        ProjectNote.objects.create(
            project=project_a, body='mine', state=NoteState.CAPTURED,
        )
        ProjectNote.objects.create(
            project=project_b, body='not mine',
            state=NoteState.CAPTURED,
        )

        result = NotesForPlannerService.fetch(project_a)

        self.assertEqual([n.body for n in result], ['mine'])


class NotesPlanningTrackerServiceTests(TestCase):
    def test_promotes_only_captured_for_target_project(self) -> None:
        _, project = _seed_project('a@example.com')
        _, other = _seed_project('b@example.com')
        captured = ProjectNote.objects.create(
            project=project, body='fresh', state=NoteState.CAPTURED,
        )
        already_in_brief = ProjectNote.objects.create(
            project=project, body='seen', state=NoteState.IN_BRIEF,
        )
        addressed = ProjectNote.objects.create(
            project=project, body='done', state=NoteState.ADDRESSED,
        )
        other_project_captured = ProjectNote.objects.create(
            project=other, body='theirs', state=NoteState.CAPTURED,
        )

        moved = NotesPlanningTrackerService.mark_considered(project)

        self.assertEqual(moved, 1)
        captured.refresh_from_db()
        already_in_brief.refresh_from_db()
        addressed.refresh_from_db()
        other_project_captured.refresh_from_db()
        self.assertEqual(captured.state, NoteState.IN_BRIEF)
        self.assertEqual(already_in_brief.state, NoteState.IN_BRIEF)
        self.assertEqual(addressed.state, NoteState.ADDRESSED)
        self.assertEqual(other_project_captured.state, NoteState.CAPTURED)


class NotesLinkToTasksServiceTests(TestCase):
    def test_links_notes_and_advances_state(self) -> None:
        _, project = _seed_project()
        task = _seed_task(project)
        note_a = ProjectNote.objects.create(
            project=project, body='bug A', intent=NoteIntent.BUG,
            state=NoteState.IN_BRIEF,
        )
        note_b = ProjectNote.objects.create(
            project=project, body='idea B', intent=NoteIntent.IDEA,
            state=NoteState.CAPTURED,
        )

        linked = NotesLinkToTasksService.link(
            task=task, note_ids=[str(note_a.id), str(note_b.id)],
        )

        self.assertEqual(linked, 2)
        note_a.refresh_from_db()
        note_b.refresh_from_db()
        self.assertEqual(note_a.task_id, task.id)
        self.assertEqual(note_b.task_id, task.id)
        self.assertEqual(note_a.state, NoteState.IN_TASK)
        self.assertEqual(note_b.state, NoteState.IN_TASK)

    def test_silently_drops_notes_from_other_projects(self) -> None:
        _, project = _seed_project('a@example.com')
        _, foreign = _seed_project('b@example.com')
        task = _seed_task(project)
        foreign_note = ProjectNote.objects.create(
            project=foreign, body='theirs', state=NoteState.CAPTURED,
        )

        linked = NotesLinkToTasksService.link(
            task=task, note_ids=[str(foreign_note.id)],
        )

        self.assertEqual(linked, 0)
        foreign_note.refresh_from_db()
        self.assertIsNone(foreign_note.task_id)
        self.assertEqual(foreign_note.state, NoteState.CAPTURED)

    def test_empty_ids_no_op(self) -> None:
        _, project = _seed_project()
        task = _seed_task(project)
        self.assertEqual(
            NotesLinkToTasksService.link(task=task, note_ids=[]), 0,
        )


class NotesAddressedByMergeServiceTests(TestCase):
    def _make_pr(
        self, project: Project, branch: str, pr_number: int = 42,
    ) -> PullRequest:
        return PullRequest.objects.create(
            project=project, pr_number=pr_number,
            repo_full_name='acme/atlas', head_branch=branch,
            status=PullRequestStatus.MERGED,
            merged_at=timezone.now(),
        )

    def test_flips_linked_notes_to_addressed(self) -> None:
        _, project = _seed_project()
        task = _seed_task(project, code='TST-001')
        note = ProjectNote.objects.create(
            project=project, body='fix flake', task=task,
            state=NoteState.IN_TASK,
        )
        unrelated = ProjectNote.objects.create(
            project=project, body='other', state=NoteState.CAPTURED,
        )
        pr = self._make_pr(project, branch='TST-001-fix-flake')

        addressed = NotesAddressedByMergeService.run(pr)

        self.assertEqual(addressed, 1)
        note.refresh_from_db()
        unrelated.refresh_from_db()
        self.assertEqual(note.state, NoteState.ADDRESSED)
        self.assertEqual(note.addressed_pr_number, pr.pr_number)
        self.assertIsNotNone(note.addressed_at)
        self.assertEqual(unrelated.state, NoteState.CAPTURED)

    def test_unknown_branch_is_a_noop(self) -> None:
        _, project = _seed_project()
        pr = self._make_pr(
            project, branch='no-task-code-here', pr_number=99,
        )
        self.assertEqual(NotesAddressedByMergeService.run(pr), 0)

    def test_already_addressed_notes_are_left_alone(self) -> None:
        _, project = _seed_project()
        task = _seed_task(project, code='TST-002')
        prior_at = timezone.now() - timedelta(days=2)
        note = ProjectNote.objects.create(
            project=project, body='done already', task=task,
            state=NoteState.ADDRESSED, addressed_at=prior_at,
            addressed_pr_number=7,
        )
        pr = self._make_pr(
            project, branch='TST-002-cleanup', pr_number=42,
        )

        addressed = NotesAddressedByMergeService.run(pr)

        self.assertEqual(addressed, 0)
        note.refresh_from_db()
        self.assertEqual(note.addressed_pr_number, 7)
        self.assertEqual(note.addressed_at, prior_at)
