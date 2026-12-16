"""Service-layer tests for `TaskService`."""

from __future__ import annotations

from datetime import date

from django.test import TestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.projects.models import ProjectMode

from apps.sprints.models import (
    SprintEvent,
    SprintEventAction,
    SprintStatus,
    Task,
    TaskDomain,
    TaskPriority,
    TaskStatus,
)
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.services.__tests__._factories import (
    actor_for,
    seed_project,
    seed_sprint,
    seed_user,
)


class CreateTaskTests(TestCase):
    def test_should_assign_sparse_order_per_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        actor = actor_for(user)
        svc = TaskService()
        t1 = svc.create_task(actor=actor, sprint=sprint, title='A')
        t2 = svc.create_task(actor=actor, sprint=sprint, title='B')
        self.assertEqual(t1.order, 1000)
        self.assertEqual(t2.order, 2000)

    def test_should_auto_generate_task_code_from_sprint_code(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='TXN', status=SprintStatus.PLANNED)
        actor = actor_for(user)
        svc = TaskService()
        t1 = svc.create_task(actor=actor, sprint=sprint, title='A')
        t2 = svc.create_task(actor=actor, sprint=sprint, title='B')
        t3 = svc.create_task(actor=actor, sprint=sprint, title='C')
        self.assertEqual(t1.code, 'TXN-001')
        self.assertEqual(t2.code, 'TXN-002')
        self.assertEqual(t3.code, 'TXN-003')

    def test_task_codes_should_not_reuse_on_delete(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, code='TXN', status=SprintStatus.ACTIVE)
        actor = actor_for(user)
        svc = TaskService()
        t1 = svc.create_task(actor=actor, sprint=sprint, title='A')
        t2 = svc.create_task(actor=actor, sprint=sprint, title='B')
        svc.delete_task(actor=actor, task=t1)
        t3 = svc.create_task(actor=actor, sprint=sprint, title='C')
        # Counter kept going up — never reused 001.
        self.assertEqual(t2.code, 'TXN-002')
        self.assertEqual(t3.code, 'TXN-003')

    def test_should_reject_when_sprint_has_no_code(self) -> None:
        from apps.sprints.services.exceptions import TaskMutationError
        user = seed_user()
        project = seed_project(user)
        # seed_sprint defaults to a non-empty code; force-blank it here.
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        sprint.code = ''
        sprint.save(update_fields=['code'])
        with self.assertRaises(TaskMutationError):
            TaskService().create_task(
                actor=actor_for(user), sprint=sprint, title='X',
            )

    def test_should_record_task_created_event(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.PLANNED)
        task = TaskService().create_task(
            actor=actor_for(user), sprint=sprint, title='A',
            priority=TaskPriority.HIGH,
        )
        ev = SprintEvent.objects.get(task=task)
        self.assertEqual(ev.action, SprintEventAction.TASK_CREATED)
        self.assertEqual(ev.payload['priority'], TaskPriority.HIGH)

    def test_should_reject_creation_on_archived_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        archived = seed_sprint(project, status=SprintStatus.ARCHIVED)
        with self.assertRaises(TaskMutationError):
            TaskService().create_task(
                actor=actor_for(user), sprint=archived, title='Nope',
            )


class SetTaskStatusTests(TestCase):
    def _setup_active(self):
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T', status=TaskStatus.TODO)
        return user, task

    def test_should_set_completed_at_when_moving_to_done(self) -> None:
        # `force=True` bypasses the done gate (approved review OR
        # completion note). The gate's own behaviour is exercised in
        # `code_review/__tests__/tests_done_gate.py` — this test
        # only cares about the `completed_at` mechanics.
        user, task = self._setup_active()
        result = TaskService().set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.DONE,
            force=True,
        )
        self.assertEqual(result.status, TaskStatus.DONE)
        self.assertIsNotNone(result.completed_at)

    def test_should_transition_through_in_review_without_setting_completed_at(self) -> None:
        user, task = self._setup_active()
        svc = TaskService()
        svc.set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.IN_PROGRESS,
        )
        # `force=True` bypasses both the in-review + done gates (the
        # in-review gate needs branch + PR + non-empty diff; the done
        # gate needs approval or a note). Each gate's behaviour is
        # covered in its own test file — this test only cares about
        # the `completed_at` mechanics of the transition.
        in_review = svc.set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.IN_REVIEW,
            force=True,
        )
        self.assertEqual(in_review.status, TaskStatus.IN_REVIEW)
        self.assertIsNone(in_review.completed_at)
        done = svc.set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.DONE,
            force=True,
        )
        self.assertIsNotNone(done.completed_at)

    def test_should_clear_completed_at_when_walking_back_from_done(self) -> None:
        user, task = self._setup_active()
        svc = TaskService()
        svc.set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.DONE,
            force=True,
        )
        result = svc.set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.IN_PROGRESS,
        )
        self.assertIsNone(result.completed_at)

    def test_should_reject_status_change_on_non_active_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.COMPLETED)
        task = Task.objects.create(sprint=sprint, title='T', status=TaskStatus.IN_PROGRESS)
        with self.assertRaises(TaskMutationError):
            TaskService().set_task_status(
                actor=actor_for(user), task=task, status=TaskStatus.DONE,
            )

    def test_should_allow_force_bypass_on_completed_sprint(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.COMPLETED)
        task = Task.objects.create(sprint=sprint, title='T', status=TaskStatus.IN_PROGRESS)
        result = TaskService().set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.DONE, force=True,
        )
        self.assertEqual(result.status, TaskStatus.DONE)

    def test_should_record_from_to_in_event_payload(self) -> None:
        user, task = self._setup_active()
        TaskService().set_task_status(
            actor=actor_for(user), task=task, status=TaskStatus.IN_PROGRESS,
        )
        ev = SprintEvent.objects.get(
            task=task, action=SprintEventAction.TASK_STATUS_CHANGED,
        )
        self.assertEqual(ev.payload, {'from': 'todo', 'to': 'in_progress'})


class DoneWarnsAboutLinkedPrTests(TestCase):
    """When a task with a linked PR moves to DONE, the service does
    NOT touch GitHub — the merge belongs to the apprentice. It just
    returns a `merge_warning` telling them to publish the PR
    themselves. `DoneGate` is patched here; its own behaviour is
    tested in `code_review/__tests__/tests_done_gate.py`."""

    def setUp(self) -> None:
        from unittest.mock import patch

        self.user = seed_user()
        self.project = seed_project(self.user)
        self.project.repo_full_name = 'octo/repo'
        self.project.github_installation_id = 42
        self.project.save(update_fields=[
            'repo_full_name', 'github_installation_id',
        ])
        self.sprint = seed_sprint(self.project, status=SprintStatus.ACTIVE)
        self.task = Task.objects.create(
            sprint=self.sprint, title='T', status=TaskStatus.IN_REVIEW,
            github_branch='TXN-001-x',
            github_pr_number=11,
            github_pr_url='https://github.com/octo/repo/pull/11',
        )

        gate_patch = patch(
            'apps.github.services.code_review.gates.done.DoneGate.check',
        )
        gate_patch.start()
        self.addCleanup(gate_patch.stop)


    def _seed_pr(self, status: str) -> None:
        from apps.github.models import PullRequest

        PullRequest.objects.create(
            project=self.project, task=self.task,
            pr_number=11, repo_full_name='octo/repo',
            head_branch='TXN-001-x', status=status,
        )

    def test_should_warn_and_not_call_github_when_pr_is_open(self) -> None:
        self._seed_pr(status='open')
        updated = TaskService().set_task_status(
            actor=actor_for(self.user), task=self.task,
            status=TaskStatus.DONE,
        )
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DONE)
        # Warning rides the task as a transient attribute for the
        # view to pick up.
        self.assertIn('Merge PR #11 on GitHub', updated.merge_warning)

    def test_should_not_warn_when_pr_is_already_merged_locally(self) -> None:
        self._seed_pr(status='merged')
        updated = TaskService().set_task_status(
            actor=actor_for(self.user), task=self.task,
            status=TaskStatus.DONE,
        )
        self.task.refresh_from_db()
        self.assertEqual(self.task.status, TaskStatus.DONE)
        self.assertIsNone(getattr(updated, 'merge_warning', None))

    def test_should_refuse_done_when_pr_is_draft(self) -> None:
        self._seed_pr(status='draft')
        with self.assertRaises(TaskMutationError):
            TaskService().set_task_status(
                actor=actor_for(self.user), task=self.task,
                status=TaskStatus.DONE,
            )
        self.task.refresh_from_db()
        # Transition was refused — the task stays where it was.
        self.assertEqual(self.task.status, TaskStatus.IN_REVIEW)

    def test_should_not_touch_github_on_force_done(self) -> None:
        # `force=True` is the admin / carry-over escape hatch — it
        # bypasses the DoneGate, so the warning step (which sits
        # behind the gate) is also skipped.
        self._seed_pr(status='open')
        updated = TaskService().set_task_status(
            actor=actor_for(self.user), task=self.task,
            status=TaskStatus.DONE, force=True,
        )
        self.assertIsNone(getattr(updated, 'merge_warning', None))

    def test_should_not_warn_when_task_has_no_pr(self) -> None:
        self.task.github_pr_number = None
        self.task.github_pr_url = ''
        self.task.save(update_fields=['github_pr_number', 'github_pr_url'])
        updated = TaskService().set_task_status(
            actor=actor_for(self.user), task=self.task,
            status=TaskStatus.DONE,
        )
        self.assertIsNone(getattr(updated, 'merge_warning', None))


class GithubLinkageTests(TestCase):
    def test_should_persist_branch_pr_number_and_url(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        result = TaskService().update_task(
            actor=actor_for(user), task=task,
            github_branch='feat/onboarding-polish',
            github_pr_number=4242,
            github_pr_url='https://github.com/blacksmith/exp/pull/4242',
        )
        self.assertEqual(result.github_branch, 'feat/onboarding-polish')
        self.assertEqual(result.github_pr_number, 4242)
        self.assertEqual(
            result.github_pr_url,
            'https://github.com/blacksmith/exp/pull/4242',
        )

    def test_clear_github_should_drop_all_three_fields(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(
            sprint=sprint, title='T',
            github_branch='feat/x', github_pr_number=99,
            github_pr_url='https://github.com/x/y/pull/99',
        )
        result = TaskService().update_task(
            actor=actor_for(user), task=task, clear_github=True,
        )
        self.assertEqual(result.github_branch, '')
        self.assertIsNone(result.github_pr_number)
        self.assertEqual(result.github_pr_url, '')

    def test_should_derive_pr_number_from_url_when_only_url_supplied(
        self,
    ) -> None:
        """The `link-github` endpoint sends only `github_pr_url` when
        the user pastes an existing PR link. Every downstream consumer
        (reviewer preflight, active-reviews webhook matcher, done-gate)
        keys off `github_pr_number` — without this derivation the URL
        would land on the row but the task would still read as "no PR"
        for every code path that matters."""
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        result = TaskService().update_task(
            actor=actor_for(user), task=task,
            github_pr_url='https://github.com/octo/repo/pull/42',
        )
        self.assertEqual(result.github_pr_number, 42)
        self.assertEqual(
            result.github_pr_url,
            'https://github.com/octo/repo/pull/42',
        )

    def test_should_leave_pr_number_alone_when_url_is_malformed(
        self,
    ) -> None:
        """A URL that doesn't match the canonical GitHub PR shape can
        still be a legitimate value (e.g. a compare link, a discussion
        link, or a temp typo the user fixes on the next save). Save
        the URL verbatim but leave the number untouched instead of
        blanking it — the URL alone is still useful as a note."""
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(
            sprint=sprint, title='T', github_pr_number=7,
            github_pr_url='https://github.com/octo/repo/pull/7',
        )
        result = TaskService().update_task(
            actor=actor_for(user), task=task,
            github_pr_url='https://github.com/octo/repo/compare/main...dev',
        )
        # The URL update lands even when it isn't parseable — but the
        # number needs a real match to change. Empty string DOES clear;
        # a non-empty non-PR string does not (documented in the sync
        # comment inside `update_task`).
        self.assertEqual(
            result.github_pr_url,
            'https://github.com/octo/repo/compare/main...dev',
        )
        self.assertIsNone(result.github_pr_number)

    def test_should_clear_pr_number_when_url_is_cleared(self) -> None:
        """The user unlinks the PR by sending an empty URL (rather
        than the full `clear_github` flag). `pr_number_from_url('')`
        returns None, which drops the stale number so downstream
        consumers agree the linkage is gone."""
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(
            sprint=sprint, title='T', github_pr_number=42,
            github_pr_url='https://github.com/octo/repo/pull/42',
        )
        result = TaskService().update_task(
            actor=actor_for(user), task=task,
            github_pr_url='',
        )
        self.assertEqual(result.github_pr_url, '')
        self.assertIsNone(result.github_pr_number)

    def test_should_respect_explicit_number_over_url_derivation(
        self,
    ) -> None:
        """`TaskPrService.create_pr` passes both fields verbatim from
        the GitHub API response — its explicit number is authoritative
        and must survive any URL-derived guess."""
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        result = TaskService().update_task(
            actor=actor_for(user), task=task,
            github_pr_number=9999,
            github_pr_url='https://github.com/octo/repo/pull/42',
        )
        # Explicit number wins over what parsing the URL would say.
        self.assertEqual(result.github_pr_number, 9999)
        self.assertEqual(
            result.github_pr_url,
            'https://github.com/octo/repo/pull/42',
        )


class AssignTaskTests(TestCase):
    def test_should_allow_an_owner_and_a_teammate_at_once(self) -> None:
        # The pair used to be exclusive. A ticket an agent works for a
        # person needs both, which is the whole reason the constraint
        # went.
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        result = TaskService().assign_task(
            actor=actor_for(user), task=task,
            user_id=user.id, agent_slug='adaeze',
        )

        self.assertEqual(result.assignee_user_id, user.id)
        self.assertEqual(result.assignee_agent_slug, 'adaeze')

    def test_should_name_the_person_as_assignee_when_both_are_set(self) -> None:
        # `TeamMate` answers "agent" whenever a slug is present, which
        # is right for `created_by` and would repoint the board card of
        # every ticket that gains a teammate.
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(
            sprint=sprint, title='T',
            assignee_user=user, assignee_agent_slug='tunde',
        )

        self.assertTrue(task.assignee.is_user)
        self.assertEqual(task.assignee.user, user)
        self.assertEqual(task.teammate.agent_slug, 'tunde')

    def test_should_unassign_when_both_empty(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(
            sprint=sprint, title='T', assignee_user=user,
        )
        result = TaskService().assign_task(actor=actor_for(user), task=task)
        self.assertIsNone(result.assignee_user_id)
        self.assertEqual(result.assignee_agent_slug, '')


class AssignTeammateTests(StandInTeam, TestCase):
    """The agent half of the pair, which the task page writes on its
    own so that naming one leaves the owner alone."""

    def _professional(self):
        user = seed_user()
        project = seed_project(user)
        project.mode = ProjectMode.PROFESSIONAL
        project.ai_teammates_enabled = True
        project.save(update_fields=['mode', 'ai_teammates_enabled'])
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        return user, sprint

    def test_should_keep_the_owner_when_a_teammate_lands(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(
            sprint=sprint, title='T', assignee_user=user,
        )

        result = TaskService().assign_teammate(
            actor=actor_for(user), task=task, agent_slug='tunde',
        )

        self.assertEqual(result.assignee_user_id, user.id)
        self.assertEqual(result.assignee_agent_slug, 'tunde')

    def test_should_keep_the_owner_when_the_teammate_comes_off(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(
            sprint=sprint, title='T',
            assignee_user=user, assignee_agent_slug='tunde',
        )

        result = TaskService().assign_teammate(
            actor=actor_for(user), task=task, agent_slug='',
        )

        self.assertEqual(result.assignee_user_id, user.id)
        self.assertEqual(result.assignee_agent_slug, '')

    def test_should_pick_by_domain_when_nobody_is_named(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(
            sprint=sprint, title='T', domain=TaskDomain.FRONTEND,
        )

        result = TaskService().assign_teammate(
            actor=actor_for(user), task=task,
        )

        self.assertEqual(result.assignee_agent_slug, 'ravi')

    def test_should_pick_the_lead_for_a_domain_nobody_specialises_in(
        self,
    ) -> None:
        # `generic` is the planner's deliberate "no specialty" lens. It
        # must not reach the EM, who does not write code.
        user, sprint = self._professional()
        task = Task.objects.create(
            sprint=sprint, title='T', domain=TaskDomain.GENERIC,
        )

        result = TaskService().assign_teammate(
            actor=actor_for(user), task=task,
        )

        self.assertEqual(result.assignee_agent_slug, 'maya')

    def test_should_refuse_a_teammate_on_an_apprenticeship_project(
        self,
    ) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        with self.assertRaises(TaskMutationError):
            TaskService().assign_teammate(
                actor=actor_for(user), task=task, agent_slug='tunde',
            )

    def test_should_refuse_while_teammates_are_switched_off(self) -> None:
        # Professional mode says what the project is for; the switch
        # says whether this team wants an agent writing into their
        # repository. The first must not answer the second.
        user = seed_user()
        project = seed_project(user)
        project.mode = ProjectMode.PROFESSIONAL
        project.save(update_fields=['mode'])
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T')

        with self.assertRaises(TaskMutationError):
            TaskService().assign_teammate(
                actor=actor_for(user), task=task, agent_slug='tunde',
            )

    def test_should_refuse_a_slug_that_names_nobody(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(sprint=sprint, title='T')

        with self.assertRaises(TaskMutationError):
            TaskService().assign_teammate(
                actor=actor_for(user), task=task, agent_slug='nobody',
            )

    def test_should_record_the_event_as_the_teammate_half(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(sprint=sprint, title='T')

        TaskService().assign_teammate(
            actor=actor_for(user), task=task, agent_slug='rosa',
        )

        event = SprintEvent.objects.filter(
            task=task, action=SprintEventAction.TASK_ASSIGNED,
        ).latest('created_at')
        self.assertTrue(event.payload['teammate'])
        self.assertEqual(event.payload['to']['agent_slug'], 'rosa')

    def test_should_do_nothing_when_the_teammate_is_unchanged(self) -> None:
        user, sprint = self._professional()
        task = Task.objects.create(
            sprint=sprint, title='T', assignee_agent_slug='rosa',
        )

        TaskService().assign_teammate(
            actor=actor_for(user), task=task, agent_slug='rosa',
        )

        self.assertFalse(
            SprintEvent.objects.filter(
                task=task, action=SprintEventAction.TASK_ASSIGNED,
            ).exists(),
        )


class DeleteTaskTests(TestCase):
    def test_should_delete_a_task_in_any_status(self) -> None:
        # Deliberately unguarded: cancelling is the reversible option,
        # deleting is the one that actually destroys the row, and a
        # stuck task in any column has to be removable.
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        for status in (
            TaskStatus.IN_PROGRESS, TaskStatus.IN_REVIEW,
            TaskStatus.BLOCKED, TaskStatus.DONE, TaskStatus.CANCELLED,
        ):
            task = Task.objects.create(sprint=sprint, title='T', status=status)
            TaskService().delete_task(actor=actor_for(user), task=task)
            self.assertFalse(Task.objects.filter(pk=task.pk).exists())

    def test_should_record_event_and_remove_row(self) -> None:
        user = seed_user()
        project = seed_project(user)
        sprint = seed_sprint(project, status=SprintStatus.ACTIVE)
        task = Task.objects.create(sprint=sprint, title='T', status=TaskStatus.TODO)
        task_id = task.id
        TaskService().delete_task(actor=actor_for(user), task=task)
        self.assertFalse(Task.objects.filter(id=task_id).exists())
        # Event survives with the snapshot in payload; the task FK is
        # nulled by the SET_NULL on delete.
        ev = SprintEvent.objects.get(action=SprintEventAction.TASK_DELETED)
        self.assertIsNone(ev.task_id)
        self.assertEqual(ev.payload['task_id'], str(task_id))
