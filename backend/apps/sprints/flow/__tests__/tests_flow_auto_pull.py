"""Automatic pulling: on a Flow project that switched it on, Build is filled from the top of Specs as room opens."""

from __future__ import annotations

from unittest import mock

from apps.ai.agent_registry import agent_registry
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowAutoPull, FlowSettingsService
from apps.sprints.flow.services.drafts.flow_draft_approval import FlowDraftApproval
from apps.sprints.flow.services.pulls import PullIntoBuild
from django.utils import timezone

from apps.sprints.models import FlowDraftPart, FlowRole, FlowSettings, SessionTicket, Task, TaskRun, TaskStatus, TaskStatusChange
from apps.sprints.services.chats.task_message_service import TaskMessageService
from apps.sprints.services.runs.task_run_service import TaskRunService


class FlowAutoPullTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        #: A teammate this install has: Studio alone has only its own agent, Experience adds its named team.
        self.teammate = next(iter(agent_registry.teammates))
        self.people(1)
        type(self.project).objects.filter(pk=self.project.pk).update(ai_teammates_enabled=True)
        self.project.refresh_from_db()
        FlowSettings.objects.create(project=self.project, build_limit=1, auto_pull=True)

    def pull(self, refusal: Exception | None = None) -> int:
        """A pull and what the moves it makes run: Build's `StartTeammate` starts each ticket's teammate. With
        `refusal`, every owner is out of credit."""
        with (
            mock.patch.object(TaskRunService, 'dispatch'),
            mock.patch.object(TaskMessageService, 'require_credit', side_effect=refusal),
        ):
            with self.captureOnCommitCallbacks(execute=True):
                return FlowAutoPull().run(self.project)

    def test_should_pull_the_top_ready_ticket_until_build_is_full(self) -> None:
        first = self.ticket(assignee_agent_slug=self.teammate, order=1)
        second = self.ticket(assignee_agent_slug=self.teammate, order=2)

        self.assertEqual(self.pull(), 1)

        first.refresh_from_db()
        second.refresh_from_db()
        self.assertEqual((first.status, second.status), (TaskStatus.BUILD, TaskStatus.SPECS))
        # A turn Flow started: nobody reads it as it works, so its agent asks nobody.
        turn = TaskRun.objects.get(session=SessionTicket.objects.get(task=first).session)
        self.assertEqual((turn.flow['role'], turn.flow['task']), (FlowRole.TEAMMATE, str(first.pk)))

    def test_should_build_in_the_chat_the_ticket_was_planned_in(self) -> None:
        from apps.sprints.flow.lifecycle.work.ticket_workspace import TicketWorkspace
        from apps.sprints.models import ProjectSession

        task = self.ticket(assignee_agent_slug=self.teammate, order=1)
        planned = TicketWorkspace().chat(task)

        self.assertEqual(self.pull(), 1)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.BUILD)
        self.assertEqual(list(ProjectSession.objects.filter(tickets__task=task).distinct()), [planned])

    def test_should_pass_over_a_ticket_whose_owner_cannot_pay_for_its_teammate(self) -> None:
        from apps.sprints.services.exceptions import TaskMutationError

        task = self.ticket(assignee_agent_slug=self.teammate, order=1)

        self.assertEqual(self.pull(TaskMutationError('No credit.')), 0)

        task.refresh_from_db()
        self.assertEqual(task.status, TaskStatus.SPECS)

    def test_should_pass_over_a_ticket_not_ready_for_build(self) -> None:
        unapproved = self.ticket(approved=False, order=1)
        blocked = self.ticket(order=2)
        Task.objects.filter(pk=blocked.pk).update(blocked_at=blocked.created_at)
        ready = self.ticket(assignee_agent_slug=self.teammate, order=3)

        self.assertEqual(PullIntoBuild().next(self.project), ready)
        self.pull()

        unapproved.refresh_from_db()
        self.assertEqual(unapproved.status, TaskStatus.SPECS)

    def approved_while_in_specs(self, **fields) -> Task:
        """A ticket in Specs whose spec was approved after it got there, with the project moving work on once it is."""
        FlowSettings.objects.filter(project=self.project).update(auto_pull=False, advance_on_approval=True)
        task = self.ticket(assignee_agent_slug=self.teammate, approved=False, **fields)
        Task.objects.filter(pk=task.pk).update(intent_approved_at=timezone.now(), spec_approved_at=timezone.now())
        return task

    def test_should_move_a_ticket_approved_while_build_was_full_once_build_has_room(self) -> None:
        building = self.ticket(TaskStatus.BUILD)
        FlowSettings.objects.filter(project=self.project).update(auto_pull=False, advance_on_approval=True)
        approved = self.ticket(assignee_agent_slug=self.teammate, approved=False)
        Task.objects.filter(pk=approved.pk).update(intent_approved_at=timezone.now())
        approved.refresh_from_db()
        approved.description = 'Build it.'
        approved.save(update_fields=['description'])
        FlowDraftApproval().approve(actor=self.actor, task=approved, part=FlowDraftPart.SPEC)

        approved.refresh_from_db()
        self.assertEqual(approved.status, TaskStatus.SPECS)
        Task.objects.filter(pk=building.pk).update(status=TaskStatus.DONE)
        self.assertEqual(self.pull(), 1)

        approved.refresh_from_db()
        self.assertEqual(approved.status, TaskStatus.BUILD)

    def test_should_leave_a_ticket_approved_before_it_came_back_to_specs(self) -> None:
        returned = self.approved_while_in_specs()
        TaskStatusChange.objects.create(task=returned, from_status=TaskStatus.BUILD, to_status=TaskStatus.SPECS)

        self.assertEqual(self.pull(), 0)

        returned.refresh_from_db()
        self.assertEqual(returned.status, TaskStatus.SPECS)

    def test_should_pull_nothing_when_the_project_has_it_switched_off(self) -> None:
        FlowSettings.objects.filter(project=self.project).update(auto_pull=False)
        ticket = self.ticket(assignee_agent_slug=self.teammate)

        self.assertEqual(self.pull(), 0)
        ticket.refresh_from_db()
        self.assertEqual(ticket.status, TaskStatus.SPECS)

    def test_should_ask_for_a_pull_once_a_ticket_moves_or_the_settings_change(self) -> None:
        from apps.sprints.services import TaskService

        planned = self.ticket(TaskStatus.PLAN)
        with mock.patch('apps.sprints.tasks.flow_auto_pull.delay') as delay:
            with self.captureOnCommitCallbacks(execute=True):
                TaskService().set_task_status(actor=self.actor, task=planned, status=TaskStatus.SPECS)
            with self.captureOnCommitCallbacks(execute=True):
                FlowSettingsService().update(user=self.owner, project=self.project, build_limit=2)

        self.assertEqual(delay.call_count, 2)
        delay.assert_called_with(str(self.project.pk))

    def test_should_not_hand_over_a_ticket_another_pull_took_first(self) -> None:
        taken = self.ticket(assignee_agent_slug=self.teammate, order=1)
        Task.objects.filter(pk=taken.pk).update(status=TaskStatus.BUILD)

        with mock.patch.object(PullIntoBuild, 'next', side_effect=[taken, None]):
            pulled = self.pull()

        self.assertEqual(pulled, 0)
        self.assertFalse(SessionTicket.objects.filter(task=taken).exists())

    def test_should_keep_the_owners_other_work_running_as_it_pulls(self) -> None:
        from apps.sprints.models import ProjectSession, TaskRun, TaskRunState
        from apps.sprints.utils.enums import ProjectSessionKind

        FlowSettings.objects.filter(project=self.project).update(build_limit=2)
        earlier = ProjectSession.objects.create(project=self.project, user=self.owner, kind=ProjectSessionKind.AGENT)
        first = self.ticket(assignee_agent_slug=self.teammate, order=1)
        second = self.ticket(assignee_agent_slug=self.teammate, order=2)

        self.assertEqual(self.pull(), 2)

        live = TaskRun.objects.filter(state__in=[TaskRunState.QUEUED, TaskRunState.RUNNING])
        self.assertEqual(set(live.values_list('session__tickets__task', flat=True)), {first.pk, second.pk})
        earlier.refresh_from_db()
        self.assertIsNone(earlier.deleted_at)

    def test_should_start_nothing_when_switched_off_while_it_waited(self) -> None:
        ticket = self.ticket(assignee_agent_slug=self.teammate)

        def switched_off_meanwhile(project, **_):
            FlowSettings.objects.filter(project=project).update(auto_pull=False)
            return ticket

        with mock.patch.object(PullIntoBuild, 'next', side_effect=switched_off_meanwhile):
            self.assertEqual(self.pull(), 0)

        self.assertFalse(SessionTicket.objects.filter(task=ticket).exists())

    def test_should_start_nothing_on_a_ticket_blocked_while_it_waited(self) -> None:
        ticket = self.ticket(assignee_agent_slug=self.teammate)

        def blocked_meanwhile(project):
            Task.objects.filter(pk=ticket.pk).update(blocked_at=ticket.created_at, blocked_reason='Key')
            return ticket

        # Picked before it was blocked: the pull reads it again under the lock.
        with mock.patch.object(PullIntoBuild, 'next', side_effect=[blocked_meanwhile(self.project), None]):
            self.assertEqual(self.pull(), 0)

        self.assertFalse(SessionTicket.objects.filter(task=ticket).exists())

    def test_should_pass_over_work_whose_owner_left_the_project(self) -> None:
        from django.utils import timezone

        from apps.projects.models import ProjectMembership
        from apps.sprints.models import ProjectSession

        FlowSettings.objects.filter(project=self.project).update(build_limit=2)
        gone = self.people(2)[1]
        left = self.ticket(owner=gone, assignee_agent_slug=self.teammate, order=1)
        ProjectMembership.objects.filter(project=self.project, user=gone).update(removed_at=timezone.now())
        stays = self.ticket(assignee_agent_slug=self.teammate, order=2)

        self.assertEqual(self.pull(), 1)

        self.assertFalse(ProjectSession.objects.filter(user=gone).exists())
        self.assertTrue(SessionTicket.objects.filter(task=stays).exists())
        left.refresh_from_db()
        self.assertEqual(left.status, TaskStatus.SPECS)

    def test_should_pull_urgent_work_first_even_with_its_owner_at_their_deploy_share(self) -> None:
        self.ticket(TaskStatus.DEPLOY)
        self.ticket(TaskStatus.DEPLOY)
        ordinary = self.ticket(assignee_agent_slug=self.teammate, order=1)
        urgent = self.ticket(assignee_agent_slug=self.teammate, order=9, expedite=True)

        self.assertEqual(PullIntoBuild().next(self.project), urgent)
        self.assertEqual(self.pull(), 1)

        urgent.refresh_from_db()
        ordinary.refresh_from_db()
        self.assertEqual((urgent.status, ordinary.status), (TaskStatus.BUILD, TaskStatus.SPECS))

    def test_should_ask_for_a_pull_when_a_ticket_is_unblocked(self) -> None:
        from apps.sprints.flow.services import FlowBlock

        ticket = self.ticket(assignee_agent_slug=self.teammate)
        FlowBlock().block(actor=self.actor, task=ticket, reason='Key')

        with mock.patch('apps.sprints.tasks.flow_auto_pull.delay') as delay:
            with self.captureOnCommitCallbacks(execute=True):
                FlowBlock().unblock(actor=self.actor, task=ticket)

        delay.assert_called_with(str(self.project.pk))

    def test_should_keep_a_change_and_its_other_work_when_the_pull_cannot_be_asked_for(self) -> None:
        later = mock.Mock()

        with mock.patch('apps.sprints.tasks.flow_auto_pull.delay', side_effect=RuntimeError('broker down')):
            with self.captureOnCommitCallbacks(execute=True):
                FlowSettingsService().update(user=self.owner, project=self.project, build_limit=3)
                from django.db import transaction

                transaction.on_commit(later)

        later.assert_called_once()
        self.assertEqual(FlowSettings.objects.get(project=self.project).build_limit, 3)

    def test_should_ask_every_project_that_pulls_from_the_periodic_job(self) -> None:
        with mock.patch('apps.sprints.tasks.flow_auto_pull.delay') as delay:
            self.assertEqual(FlowAutoPull.wake_all(), 1)

        delay.assert_called_once_with(str(self.project.pk))

    def test_should_pass_over_a_ticket_it_cannot_hand_over_and_pull_the_next(self) -> None:
        from apps.sprints.services.exceptions import TaskMutationError

        stuck = self.ticket(assignee_agent_slug=self.teammate, order=1)
        after = self.ticket(assignee_agent_slug=self.teammate, order=2)
        tried = []

        def hand_over(project, pull, task):
            tried.append(task.pk)
            if task.pk == stuck.pk:
                raise TaskMutationError('Top up to keep chatting.')
            Task.objects.filter(pk=task.pk).update(status=TaskStatus.BUILD)
            return True

        with mock.patch.object(FlowAutoPull, '_pull', side_effect=hand_over):
            self.assertEqual(FlowAutoPull().run(self.project), 1)

        self.assertEqual(tried, [stuck.pk, after.pk])

    def test_should_stop_once_build_is_full(self) -> None:
        from apps.sprints.flow.services.stage_full import StageFull

        self.ticket(assignee_agent_slug=self.teammate, order=1)
        self.ticket(assignee_agent_slug=self.teammate, order=2)

        with mock.patch.object(
            FlowAutoPull, '_pull', side_effect=StageFull(stage=TaskStatus.BUILD, count=1, limit=1, tickets=[])
        ) as pull:
            self.assertEqual(FlowAutoPull().run(self.project), 0)

        pull.assert_called_once()
