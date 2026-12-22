"""`ActivityCollector` — gathers one project's ingested activity for a
UTC window and buckets it per developer.

"Ingested" is the operative word: every signal here already lives in
our DB (sprint audit events, pull requests, review comments). The
collector makes **zero** external calls, so a nightly fan-out over
thousands of projects never touches the GitHub API and never risks a
rate-limit storm.

Attribution follows the strongest link available:
  - task completions → the `SprintEvent.actor_user` who moved it,
  - pull requests → the assignee of the PR's linked task, falling back
    to the project owner when a PR carries no task,
  - review comments → whoever the parent PR is attributed to.

All lookups are batched (one query per signal type, grouped in Python)
so cost is O(signals), not O(developers × signals).
"""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any

from django.db.models import Max, Q

from apps.github.models import PullRequestStatus
from apps.projects.models import ProjectMembership
from apps.sprints.models import BUILDING_STATUSES, REVIEWING_STATUSES, SprintEventAction, TaskStatus

# A task in flight this long (days in its current status) without moving
# is treated as stalling — the EM surfaces it as a blocker.
_STALL_DAYS = 2

# Bounds so a chatty day stays cheap to summarize: at most this many
# excerpts per source, each trimmed to this many characters. The EM
# reads the substance, not a transcript.
_MAX_DISCUSSION_ITEMS = 20
_EXCERPT_CHARS = 240


def _excerpt(text: str | None) -> str:
    """Whitespace-collapsed, length-capped excerpt of one comment /
    message. Empty string when there's nothing to say."""
    collapsed = ' '.join((text or '').split())
    if len(collapsed) <= _EXCERPT_CHARS:
        return collapsed
    return collapsed[:_EXCERPT_CHARS].rstrip() + '…'


def _blocks_text(blocks) -> str:
    """Flatten a message's Anthropic-style `content_blocks` to its text."""
    if not isinstance(blocks, list):
        return ''
    parts = [
        b.get('text', '') for b in blocks
        if isinstance(b, dict) and b.get('type') == 'text'
    ]
    return ' '.join(p for p in parts if p)


@dataclass(frozen=True)
class PullRequestRef:
    number: int
    branch: str
    task_title: str


@dataclass(frozen=True)
class TaskRef:
    code: str
    title: str


@dataclass(frozen=True)
class InFlightTask:
    code: str
    title: str
    status: str
    days_in_status: int

    @property
    def is_stalled(self) -> bool:
        return self.days_in_status >= _STALL_DAYS


@dataclass
class DeveloperActivity:
    """One developer's activity on one project for the window. Passed
    straight to the summarizer; `is_empty` lets the caller cheap-skip a
    developer who did nothing without spending an LLM token."""

    project: Any
    user: Any
    prs_opened: list[PullRequestRef] = field(default_factory=list)
    prs_merged: list[PullRequestRef] = field(default_factory=list)
    tasks_completed: list[TaskRef] = field(default_factory=list)
    review_comments: int = 0
    # Discussion content (not counts) — the substance of what the
    # developer wrote in task threads and channels, so the EM can report
    # what actually happened rather than tallying.
    task_comment_texts: list[str] = field(default_factory=list)
    channel_message_texts: list[str] = field(default_factory=list)
    # Open tasks assigned to the developer — continuity signal. A day
    # with only in-flight work still reports ("still on X"); anything
    # stalled past the threshold becomes a blocker.
    in_flight: list[InFlightTask] = field(default_factory=list)

    @property
    def is_empty(self) -> bool:
        return not (
            self.prs_opened
            or self.prs_merged
            or self.tasks_completed
            or self.review_comments
            or self.task_comment_texts
            or self.channel_message_texts
            or self.in_flight
        )

    def source_stats(self) -> dict[str, int]:
        return {
            'prs_opened': len(self.prs_opened),
            'prs_merged': len(self.prs_merged),
            'tasks_completed': len(self.tasks_completed),
            'review_comments': self.review_comments,
        }


class ActivityCollector:
    def collect(
        self, *, project, start: datetime, end: datetime,
    ) -> list[DeveloperActivity]:
        """One `DeveloperActivity` per active member of `project` (empty
        ones included — the summarizer decides whether to skip)."""
        members = list(
            ProjectMembership.objects.active()
            .filter(project=project)
            .select_related('user')
        )
        buckets = {
            m.user_id: DeveloperActivity(project=project, user=m.user)
            for m in members
        }
        member_ids = set(buckets)
        if not member_ids:
            return []

        self._add_completed_tasks(project, start, end, member_ids, buckets)
        pr_owner_by_id = self._add_pull_requests(
            project, start, end, member_ids, buckets,
        )
        self._add_review_comments(project, start, end, pr_owner_by_id, buckets)
        self._add_task_comments(project, start, end, member_ids, buckets)
        self._add_channel_messages(project, start, end, member_ids, buckets)
        self._add_in_flight(project, end, member_ids, buckets)
        return list(buckets.values())

    # ── signal collectors ────────────────────────────────────────────

    @staticmethod
    def _add_completed_tasks(
        project, start, end, member_ids, buckets,
    ) -> None:
        from apps.sprints.models import SprintEvent

        events = (
            SprintEvent.objects
            .filter(
                sprint__project=project,
                action=SprintEventAction.TASK_STATUS_CHANGED,
                payload__to=TaskStatus.DONE,
                created_at__gte=start,
                created_at__lt=end,
                actor_user_id__in=member_ids,
                task__isnull=False,
            )
            .select_related('task')
        )
        for event in events:
            buckets[event.actor_user_id].tasks_completed.append(
                TaskRef(code=event.task.code, title=event.task.title),
            )

    def _add_pull_requests(
        self, project, start, end, member_ids, buckets,
    ) -> dict[Any, Any]:
        """Buckets PRs opened/merged in the window and returns a
        `{pull_request_id: attributed_user_id}` map the comment pass
        reuses so it doesn't re-derive attribution."""
        from apps.github.models import PullRequest

        prs = (
            PullRequest.objects
            .filter(project=project)
            .filter(
                Q(opened_at__gte=start, opened_at__lt=end)
                | Q(merged_at__gte=start, merged_at__lt=end),
            )
            .select_related('task')
        )
        from apps.projects.services.project_workers import ProjectWorkers

        # Unassigned work is credited to whoever does the project's
        # work, never to a manager who only owns it.
        owner_of_project = ProjectWorkers.primary_or_manager(project).pk
        pr_owner_by_id: dict[Any, Any] = {}
        for pr in prs:
            owner_id = self._attribute(pr.task, member_ids, owner_of_project)
            if owner_id is None:
                continue
            pr_owner_by_id[pr.id] = owner_id
            ref = PullRequestRef(
                number=pr.pr_number,
                branch=pr.head_branch,
                task_title=pr.task.title if pr.task_id else '',
            )
            if start <= pr.opened_at < end:
                buckets[owner_id].prs_opened.append(ref)
            if (
                pr.status == PullRequestStatus.MERGED
                and pr.merged_at is not None
                and start <= pr.merged_at < end
            ):
                buckets[owner_id].prs_merged.append(ref)
        return pr_owner_by_id

    @staticmethod
    def _add_review_comments(
        project, start, end, pr_owner_by_id, buckets,
    ) -> None:
        from apps.github.models import CommentRole, ReviewComment

        # Only human ("user") comments count as developer engagement —
        # the bot reviewer's own comments are noise for a "what did the
        # developer do" read.
        comments = (
            ReviewComment.objects
            .filter(
                pull_request__project=project,
                role=CommentRole.USER,
                posted_at__gte=start,
                posted_at__lt=end,
            )
            .values_list('pull_request_id', flat=True)
        )
        for pull_request_id in comments:
            owner_id = pr_owner_by_id.get(pull_request_id)
            if owner_id is not None:
                buckets[owner_id].review_comments += 1

    @staticmethod
    def _add_task_comments(project, start, end, member_ids, buckets) -> None:
        from django.contrib.contenttypes.models import ContentType

        from apps.comments.models import Comment
        from apps.sprints.models import Task

        task_ct = ContentType.objects.get_for_model(Task)
        task_ids = list(
            Task.objects
            .filter(sprint__project=project)
            .values_list('id', flat=True),
        )

        # Attributed directly to the author — the substance, bounded.
        rows = (
            Comment.objects
            .filter(
                subject_type=task_ct,
                subject_id__in=task_ids,
                author_user_id__in=member_ids,
                deleted_at__isnull=True,
                created_at__gte=start,
                created_at__lt=end,
            )
            .order_by('created_at')
            .values_list('author_user_id', 'body')
        )
        for author_id, body in rows:
            texts = buckets[author_id].task_comment_texts
            excerpt = _excerpt(body)
            if excerpt and len(texts) < _MAX_DISCUSSION_ITEMS:
                texts.append(excerpt)

    @staticmethod
    def _add_channel_messages(project, start, end, member_ids, buckets) -> None:
        from apps.ai.models import Message

        # The developer's own messages in the project's channels / DMs.
        rows = (
            Message.objects
            .filter(
                conversation__project=project,
                sender_user_id__in=member_ids,
                deleted_at__isnull=True,
                created_at__gte=start,
                created_at__lt=end,
            )
            .order_by('created_at')
            .values_list('sender_user_id', 'content_blocks')
        )
        for sender_id, blocks in rows:
            texts = buckets[sender_id].channel_message_texts
            excerpt = _excerpt(_blocks_text(blocks))
            if excerpt and len(texts) < _MAX_DISCUSSION_ITEMS:
                texts.append(excerpt)

    @staticmethod
    def _add_in_flight(project, end, member_ids, buckets) -> None:
        from apps.sprints.models import SprintEvent, Task

        # A point-in-time snapshot (as of the window end), not windowed by
        # activity — an open task that didn't move today is exactly what
        # this signal is for.
        tasks = list(
            Task.objects.filter(
                sprint__project=project,
                assignee_user_id__in=member_ids,
                status__in=[*BUILDING_STATUSES, *REVIEWING_STATUSES],
            )
        )
        if not tasks:
            return

        # When each task entered its current status — the latest status
        # change on or before the window end. One grouped query.
        entered_by_task = dict(
            SprintEvent.objects
            .filter(
                task_id__in=[t.id for t in tasks],
                action=SprintEventAction.TASK_STATUS_CHANGED,
                created_at__lte=end,
            )
            .values('task_id')
            .annotate(last=Max('created_at'))
            .values_list('task_id', 'last')
        )
        for task in tasks:
            entered = entered_by_task.get(task.id) or task.created_at
            days = max(0, (end - entered).days)
            buckets[task.assignee_user_id].in_flight.append(
                InFlightTask(
                    code=task.code, title=task.title,
                    status=task.status, days_in_status=days,
                )
            )

    @staticmethod
    def _attribute(task, member_ids, fallback_user_id):
        """The active member a signal belongs to: the linked task's
        assignee when they're still on the project, otherwise the
        person doing the project's work."""
        if task is not None and task.assignee_user_id in member_ids:
            return task.assignee_user_id
        if fallback_user_id in member_ids:
            return fallback_user_id
        return None
