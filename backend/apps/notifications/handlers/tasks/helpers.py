"""Task-handler helpers — model fetches kept out of the prerender /
render bodies so callers stay easy to read.
"""

from __future__ import annotations

from typing import Any

from apps.ai.team_duties import TeamDuties, TeamDuty
from apps.ai.utils.agent_identity import duty_holder_name
from apps.comments.models import Comment
from apps.notifications.utils.email_assets import agent_display_name
from apps.sprints.models import Task


def fetch_comment(comment_id: Any) -> Comment | None:
    if not comment_id:
        return None
    return (
        Comment.objects
        .select_related('subject_type', 'author_user')
        .filter(pk=comment_id)
        .first()
    )


def fetch_task(task_id: Any) -> Task | None:
    if not task_id:
        return None
    return (
        Task.objects
        .select_related('sprint__project__organization')
        .filter(pk=task_id)
        .first()
    )


def task_owner(task: Task):
    """The human who should hear about something happening to this
    task: the assigned member first, then whoever created it, then
    the person doing the project's work (for fully agent-run tasks).
    None when nothing resolves.

    Shared by the comment signal and the PR-review handler so the two
    can't drift on what "owns a task" means.
    """
    from apps.projects.services.project_workers import ProjectWorkers

    return (
        task.assignee_user
        or task.created_by_user
        or ProjectWorkers.primary_or_manager(task.sprint.project)
    )


def author_label(comment: Comment) -> str:
    """Human-readable name for whoever wrote the comment — agent slug
    capitalised, or the author user's first name, or 'A teammate' as
    a safe default."""
    slug = (comment.author_agent_slug or '').strip()
    if slug:
        return slug.capitalize()
    if comment.author_user_id:
        first = (
            getattr(comment.author_user, 'first_name', '') or ''
        ).strip()
        if first:
            return first
    return 'A teammate'


def reviewer_context() -> dict[str, str]:
    """Who reviewed the pull request, for an email's template."""
    slug = TeamDuties.reviewer_slug()
    return {
        'reviewer_slug': slug,
        'reviewer_name': duty_holder_name(TeamDuty.REVIEW_PULL_REQUESTS),
        'reviewer_label': agent_display_name(slug),
    }
