from __future__ import annotations

import logging

from celery import shared_task
from django.utils import timezone

from apps.ai.utils.agent_actor import planner_actor

logger = logging.getLogger('apps.sprints.tasks')


@shared_task(name='sprints.auto_start_due_sprints')
def auto_start_due_sprints() -> int:
    """Promote `planned` sprints whose `start_date` has arrived to
    `active`, attributed to the EM. Every due sprint starts: a project
    may run several at once. Returns the number of sprints started."""
    from apps.sprints.models import Sprint, SprintStatus
    from apps.sprints.services import SprintService

    today = timezone.now().date()
    due = (
        Sprint.objects.filter(status=SprintStatus.PLANNED, start_date__lte=today)
        # A proposal nobody has accepted has no tickets and no agreed
        # scope; it waits. `start_sprint` refuses it too — this just
        # keeps it out of the morning's failures.
        .filter(accepted_at__isnull=False)
        .select_related('project', 'project__user')
        .order_by('project_id', 'start_date', 'number')
    )

    service = SprintService()
    started = 0
    for sprint in due:
        # The road has not reached it: it starts once it has, not by the date.
        if sprint.is_locked:
            continue
        actor = planner_actor(sprint.project.user)
        try:
            service.start_sprint(actor=actor, sprint=sprint)
        except Exception:
            logger.exception(
                'auto-start failed for sprint %s on project %s',
                sprint.id,
                sprint.project_id,
            )
            continue
        _stamp_kickoff_note(service, actor, sprint)
        started += 1
    return started


def _stamp_kickoff_note(service, actor, sprint) -> None:
    """Drop a starter em_note on the freshly-started sprint so the
    apprentice sees the EM's voice on the new active state, not a
    silent flip. Skips when she already left a planning note — that
    one's load-bearing context we don't overwrite."""
    if sprint.em_note:
        return
    note = _kickoff_note(sprint)
    try:
        service.set_em_note(actor=actor, sprint=sprint, note=note)
    except Exception:
        logger.exception(
            'kickoff note failed for sprint %s on project %s',
            sprint.id,
            sprint.project_id,
        )


def _kickoff_note(sprint) -> str:
    focus_slug = sprint.focus_competency_slug
    if focus_slug:
        focus = focus_slug.replace('_', ' ')
        return f'Sprint {sprint.number:02d} is live. Focus is {focus}: let’s get into it.'
    return f'Sprint {sprint.number:02d} is live. Let’s get into it.'


@shared_task(name='sprints.flag_overdue_sprints')
def flag_overdue_sprints() -> int:
    """Drop an EM nudge on `active` sprints that ran past their
    `end_date`. The note names the open-task count so the apprentice
    sees both that the sprint slipped and what's left to wrap up.

    Re-runs are idempotent — `set_em_note` short-circuits when the
    note hasn't changed, and the note is fully derived from sprint
    state (number + open count) so a second sweep on the same day
    produces the same string.
    """
    from apps.sprints.models import Sprint, SprintStatus
    from apps.sprints.services import SprintService

    today = timezone.now().date()
    overdue = Sprint.objects.filter(status=SprintStatus.ACTIVE, end_date__lt=today).select_related(
        'project', 'project__user'
    )

    service = SprintService()
    flagged = 0
    for sprint in overdue:
        actor = planner_actor(sprint.project.user)
        note = _overdue_note(sprint)
        try:
            updated = service.set_em_note(actor=actor, sprint=sprint, note=note)
        except Exception:
            logger.exception(
                'overdue nudge failed for sprint %s on project %s',
                sprint.id,
                sprint.project_id,
            )
            continue
        if updated.em_note == note and updated.em_note_set_by_agent == actor.agent_slug:
            flagged += 1
    return flagged


def _overdue_note(sprint) -> str:
    from apps.sprints.models import CLOSED_STATUSES

    open_count = sprint.tasks.exclude(status__in=CLOSED_STATUSES).count()
    if open_count == 0:
        return f'Sprint {sprint.number:02d} ran past its end date — every task shipped though. Let’s close it out.'
    label = '1 task' if open_count == 1 else f'{open_count} tasks'
    return f'Sprint {sprint.number:02d} ran past its end date with {label} still open. Let’s wrap up or carry over.'


@shared_task(name='sprints.sweep_dead_runs')
def sweep_dead_runs() -> int:
    """End runs whose worker died, and send each to be carried on, or ended when it was ending; and wake, or end,
    runs waiting to start that nothing tries. See `DeadRuns` and `UnheardRuns`."""
    from apps.sprints.services.task_work.dead_runs import DeadRuns
    from apps.sprints.services.task_work.unheard_runs import UnheardRuns

    return len(DeadRuns().sweep()) + len(UnheardRuns().sweep())


# On the codebase queue: saving a session's work reaches into its sandbox,
# which only that worker can.
@shared_task(name='sprints.take_down_ended_session', queue='codebase')
def take_down_ended_session(run_id: str) -> None:
    """Save the work of a session stopped while ending, and take its sandbox. See `SessionEnding`."""
    from apps.sprints.services.task_work.session_ending import SessionEnding

    SessionEnding().take_down(run_id)


# On the codebase queue: taking a dead run's work back reaches into its
# sandbox, which only that worker can.
@shared_task(name='sprints.carry_on_dead_run', queue='codebase')
def carry_on_dead_run(run_id: str) -> None:
    """Save what a dead run left in its sandbox, then carry it on. See `DeadRuns`."""
    from apps.sprints.services.task_work.dead_runs import DeadRuns

    DeadRuns().carry_on(run_id)


@shared_task(name='sprints.flow_auto_pull')
def flow_auto_pull(project_id: str) -> int:
    """Fill a Flow project's stages on their own (`FlowAutoPull`)."""
    from apps.projects.models import Project
    from apps.sprints.flow.services.flow_auto_pull import FlowAutoPull

    project = Project.objects.filter(pk=project_id).first()
    return FlowAutoPull().run(project) if project is not None else 0


@shared_task(name='sprints.flow_run_actions')
def flow_run_actions(task_id: str) -> None:
    """Run a ticket's queued Flow stage actions, in order (`FlowActionRunner`)."""
    from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner

    FlowActionRunner().run_ticket(task_id)


@shared_task(name='sprints.flow_recover_actions')
def flow_recover_actions() -> int:
    """Send again the Flow action runs a lost job left queued."""
    from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner

    return FlowActionRunner().recover()


@shared_task(name='sprints.flow_auto_pull_all')
def flow_auto_pull_all() -> int:
    """Ask for a pull on every Flow project: makes up a wake lost on the way."""
    from apps.sprints.flow.services.flow_auto_pull import FlowAutoPull

    return FlowAutoPull.wake_all()


#: How long a review asked for in a busy chat waits before asking again, and how often: about half an hour in all.
REVIEW_IN_CHAT_RETRY_SECONDS = 30
REVIEW_IN_CHAT_MAX_RETRIES = 60


@shared_task(bind=True, name='sprints.review_in_chat', max_retries=REVIEW_IN_CHAT_MAX_RETRIES)
def review_in_chat(self, task_id: str) -> str:
    """Ask the reviewer in the ticket's chat (`ReviewInChat`), again while another agent's turn is under way there."""
    from celery.exceptions import MaxRetriesExceededError

    from apps.sprints.models import Task
    from apps.sprints.models.enums.review_ask_outcome import ReviewAskOutcome
    from apps.sprints.services.chats.review_in_chat import ReviewInChat

    task = Task.objects.select_related('sprint__project').filter(pk=task_id).first()
    if task is None:
        return ReviewAskOutcome.NOWHERE
    outcome = ReviewInChat().ask(task)
    if outcome == ReviewAskOutcome.BUSY:
        try:
            raise self.retry(countdown=REVIEW_IN_CHAT_RETRY_SECONDS)
        except MaxRetriesExceededError:
            logger.warning('review in chat: ticket %s chat stayed busy, the reviewer was never asked', task_id)
    return outcome
