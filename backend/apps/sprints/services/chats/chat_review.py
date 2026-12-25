"""`ChatReview` — the reviewer's review of a chat's pull request, as the chat's agent is told it, and asking for it again.

The review stays where it is posted, on the pull request and the ticket; the chat's agent is only told it, in the brief
of the turn that follows, and asks the person whether to fix what it found."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from apps.sprints.models import ProjectSession, Task, TaskRun, TaskStatus
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.runs.task_run_service import TaskRunService
from apps.sprints.services.chats.studio_notices import StudioNotices

if TYPE_CHECKING:
    from django.db.models import QuerySet

    from apps.github.models import ReviewRound

__all__ = ['ChatReview']

logger = logging.getLogger(__name__)


class ChatReview:
    def __init__(self, runs: TaskRunService | None = None) -> None:
        self._runs = runs or TaskRunService()

    def tell(self, task: Task) -> None:
        """The reviewer has reviewed the pull request a chat works this ticket in: each such chat takes a turn, unless one is
        running, which its next turn then tells."""
        round_ = self._latest_round(task)
        for session in self.chats_on(task):
            if round_ is not None:
                StudioNotices().reviewed(session, round_)
            try:
                if self._runs.live_run_for(session) is None:
                    self._runs.queue(session, TaskRunKind.TURN, agent_slug=session.agent_slug)
            except Exception:
                logger.exception('chat review: could not wake chat %s after its review', session.pk)

    @staticmethod
    def _latest_round(task: Task) -> 'ReviewRound | None':
        """The verdict just posted on the ticket's pull request."""
        return ChatReview._verdicts(task.sprint.project_id, {task.github_pr_number}).order_by('-posted_at').first()

    @staticmethod
    def _verdicts(project_id, numbers: set) -> 'QuerySet[ReviewRound]':
        """The rounds that approved or asked for changes on these pull requests of the project."""
        from apps.github.models import ReviewResult, ReviewRound

        return ReviewRound.objects.select_related('pull_request').filter(
            pull_request__project_id=project_id, pull_request__pr_number__in=numbers,
            result__in=(ReviewResult.APPROVED, ReviewResult.CHANGES_REQUESTED),
        )

    @staticmethod
    def chats_on(task: Task) -> 'QuerySet[ProjectSession]':
        """The chats working this ticket in its pull request, the latest first."""
        if not task.github_pr_number:
            return ProjectSession.objects.none()
        return ProjectSession.objects.filter(
            tickets__task=task, github_pr_number=task.github_pr_number, deleted_at__isnull=True,
        ).distinct().order_by('-updated_at')

    @classmethod
    def brief(cls, run: TaskRun) -> str:
        """The newest review of the chat's pull request, when it was posted after the chat's last turn began; ''
        when there is none new."""
        round_ = cls._newest(run)
        if round_ is None:
            return ''
        return cls._said(round_, round_.pull_request.pr_number)

    @staticmethod
    def start(task: Task, *, on_commit: bool = False) -> bool:
        """The reviewer queued for the chat's pull request, through this ticket on it, when the project's plan has code
        review; whether it was."""
        from apps.github.services.code_review import ReviewDispatch, ReviewPlan

        if not ReviewPlan.allows(task):
            return False
        ReviewDispatch.review(task, on_commit=on_commit)
        return True

    @classmethod
    def for_ticket(cls, task: Task, *, actor) -> str:
        """One of the chat's tickets, in a pull request of its own, sent to the reviewer: moved to In review first when
        not yet handed over, or reviewed where it is already further on. '' once queued, or what stands in the way."""
        from apps.sprints.services import TaskMutationError
        from apps.sprints.services.tasks.task_service import TaskService

        try:
            TaskService().trigger_pr_review(actor=actor, task=task)
        except TaskMutationError as refused:
            return str(refused)
        return ''

    @classmethod
    def again(cls, session: ProjectSession) -> str:
        """The reviewer asked to review the chat's pull request, by the agent or from the pull request's card. The chat's
        tickets on it not yet in review move into review with it, so its verdict moves them all on together, and it
        reviews it once, through the first of them in review: '' once queued, or what stands in the way."""
        from apps.github.services.code_review import ReviewPlan

        from apps.sprints.services.tasks.pull_request_tickets import PullRequestTickets
        from apps.sprints.services.tasks.stage_routes.stage_routes import StageRoutes
        from apps.sprints.services.tasks.task_stage_router import TaskStageRouter

        if not session.github_pr_number:
            return 'No pull request is linked to this chat yet. Open one and link it first.'
        tickets = list(
            Task.objects.select_related('sprint__project')
            .filter(sessions_worked_in__session=session, github_pr_number=session.github_pr_number)
            .exclude(status__in=(TaskStatus.DRAFT, *PullRequestTickets.FINISHED))
            .order_by('created_at'),
        )
        if not tickets:
            return 'None of the tickets this chat works is still open, so there is nothing for the reviewer to review.'
        if not ReviewPlan.allows(tickets[0]):
            return "The project's plan has no code review."
        route = StageRoutes.of(tickets[0])
        moved = [ticket for ticket in tickets if ticket.status in route.BEFORE_REVIEW]
        for ticket in moved:
            TaskStageRouter.move(ticket, route.REVIEWING)
        if route.REVIEWS_ON_ENTRY and any(ticket.status == route.REVIEWING for ticket in moved):
            return ''
        reviewed = next((ticket for ticket in tickets if ticket.status == route.REVIEWING), tickets[0])
        cls.start(reviewed)
        return ''

    @staticmethod
    def _pull_requests_of(session: ProjectSession) -> set[int]:
        """The chat's pull request and those its tickets went out in of their own."""
        own = Task.objects.filter(sessions_worked_in__session=session, github_pr_number__isnull=False)
        numbers = set(own.values_list('github_pr_number', flat=True))
        if session.github_pr_number:
            numbers.add(session.github_pr_number)
        return numbers

    @classmethod
    def _newest(cls, run: TaskRun) -> 'ReviewRound | None':

        session = run.session
        numbers = cls._pull_requests_of(session) if session is not None else set()
        if not numbers:
            return None
        last = TaskRun.objects.filter(session=session, created_at__lt=run.created_at).order_by('-created_at').first()
        rounds = cls._verdicts(session.project_id, numbers)
        if last is not None:
            rounds = rounds.filter(posted_at__gt=last.created_at)
        return rounds.order_by('-posted_at').first()

    @staticmethod
    def _said(round_: 'ReviewRound', number: int) -> str:
        from apps.github.models import ReviewResult

        if round_.result == ReviewResult.APPROVED:
            return (
                f'## The reviewer reviewed the pull request\n\nThe reviewer approved pull request #{number}. '
                'Tell the developer, in a line.'
            )
        found = '\n'.join(
            f"- `{each.get('file', '')}:{each.get('line', '')}` ({each.get('severity', '')}): {each.get('summary', '')}"
            for each in round_.findings or []
        )
        parts = [
            f'## The reviewer reviewed the pull request\n\nThe reviewer requested changes on pull request #{number}.',
            round_.summary_text.strip(),
            found,
            'Tell the developer what it found, in a few lines, and ask with `AskUserQuestion` whether you should fix it. '
            'Change nothing until they say so. Once it is fixed and pushed, ask the same way whether to send it back to '
            'the reviewer, and call `request_review` when they say to.',
        ]
        return '\n\n'.join(part for part in parts if part)
