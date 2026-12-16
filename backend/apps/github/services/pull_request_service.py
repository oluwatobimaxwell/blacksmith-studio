from __future__ import annotations

import logging
from datetime import datetime

from apps.projects.models import Project
from apps.sprints.models import ProjectSession, Task

from apps.github.models import PullRequest, ReviewResult, ReviewRound
from apps.github.services.task_linkage import TaskLinkage

logger = logging.getLogger(__name__)

__all__ = ['PullRequestService']


class PullRequestService:
    @staticmethod
    def get_or_create(
        *,
        project: Project,
        pr_number: int,
        repo_full_name: str = '',
        head_branch: str = '',
        task: Task | None = None,
        session: ProjectSession | None = None,
    ) -> PullRequest:
        """The row for pull request `pr_number`, linked to its ticket, or to the project session whose chat opened it.

        `task` or `session` is known when the pull request was opened for one, and wins. Otherwise either is read off
        the branch, for a row that has neither yet: a row first seen before its branch or its owner was known is
        linked the next time it is seen.
        """
        pr, created = PullRequest.objects.get_or_create(
            project=project,
            pr_number=pr_number,
            defaults={'repo_full_name': repo_full_name or project.repo_full_name, 'head_branch': head_branch},
        )
        head_branch = pr.head_branch or head_branch
        if task is None and session is None:
            task = pr.task or TaskLinkage.resolve_by_branch(head_branch, project=project)
        if task is None and session is None:
            session = pr.session or PullRequestService._session_on(head_branch, project)
        owner = (head_branch, task, session)
        if created or owner != (pr.head_branch, pr.task, pr.session):
            newly_linked = (task, session) != (pr.task, pr.session) and (task or session) is not None
            pr.head_branch, pr.task, pr.session = owner
            pr.save(update_fields=['head_branch', 'task', 'session', 'updated_at'])
            if created or newly_linked:
                PullRequestService.announce_ticket(pr)
        return pr

    @staticmethod
    def _session_on(head_branch: str, project: Project) -> ProjectSession | None:
        """The project session whose work is on the branch: a pull request its teammate opened with `gh`."""
        if not head_branch:
            return None
        return ProjectSession.objects.filter(project=project, branch=head_branch).order_by('-created_at').first()

    @staticmethod
    def announce_ticket(pr: PullRequest) -> None:
        """The ticket shows its pull request, on its card and its page."""
        if not pr.task_id:
            return
        from apps.sprints.services.live import TaskLive

        TaskLive().publish(pr.task_id)

    @staticmethod
    def apply_review_round(
        pr: PullRequest,
        *,
        commit_sha: str,
        model: str,
        findings_total: int,
        findings_by_severity: dict,
        mention_triggered: bool,
        posted_at: datetime,
        result: str = ReviewResult.PENDING,
        summary_text: str = '',
        findings: list | None = None,
    ) -> ReviewRound:
        """One round per (pull request, commit).

        A pass that never read the code does not overwrite one that
        did. Both land on the same commit and the row is keyed on it,
        so without this a review that failed seconds after a good one
        would replace `changes_requested` with `incomplete` — and the
        done gate, which reads exactly this field, would start
        refusing a ticket somebody had already been told about.
        """
        if PullRequestService._would_erase_a_verdict(
            pr, commit_sha, result,
        ):
            logger.info(
                'pr %s: keeping the landed verdict on %s over %r',
                pr.pr_number, commit_sha[:7], result,
            )
            return ReviewRound.objects.get(
                pull_request=pr, commit_sha=commit_sha,
            )

        round_, _ = ReviewRound.objects.update_or_create(
            pull_request=pr,
            commit_sha=commit_sha,
            defaults={
                'model': model,
                'findings_total': findings_total,
                'findings_by_severity': findings_by_severity,
                'mention_triggered': mention_triggered,
                'posted_at': posted_at,
                'result': result,
                'summary_text': summary_text,
                'findings': findings or [],
            },
        )
        if pr.head_sha != commit_sha:
            pr.head_sha = commit_sha
            pr.save(update_fields=['head_sha', 'updated_at'])
        return round_

    @staticmethod
    def _would_erase_a_verdict(
        pr: PullRequest, commit_sha: str, result: str,
    ) -> bool:
        """Whether this write replaces a real answer with a non-answer.

        Only `pending`, `incomplete` and `cancelled` can erase
        anything: none of them read the code, so none has standing to
        overwrite a round that did. Cancelling a re-review must not
        take down the verdict the previous pass left on the same
        commit.
        """
        if result not in (
            ReviewResult.PENDING,
            ReviewResult.INCOMPLETE,
            ReviewResult.CANCELLED,
        ):
            return False
        return (
            ReviewRound.objects
            .filter(pull_request=pr, commit_sha=commit_sha)
            .exclude(result__in=(
                ReviewResult.PENDING, ReviewResult.INCOMPLETE,
            ))
            .exists()
        )
