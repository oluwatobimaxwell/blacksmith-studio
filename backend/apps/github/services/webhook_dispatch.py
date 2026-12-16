from __future__ import annotations

import logging
from datetime import datetime
from datetime import timezone as dt_timezone
from typing import Any, Callable

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone

from apps.github.models import PullRequest, ReviewComment
from apps.github.models.pull_request import PullRequestStatus
from apps.github.models.review_comment import CommentRole, CommentSource
from apps.github.services.project_lookup import ProjectLookup
from apps.github.services.pull_request_service import PullRequestService

__all__ = ['WebhookDispatcher']

logger = logging.getLogger('apps.github.webhook')


class WebhookDispatcher:
    def handle(self, event: str, payload: dict[str, Any]) -> None:
        handler = self._dispatch_table().get(event)
        if handler is None:
            return
        handler(payload)

    def _dispatch_table(self) -> dict[str, Callable[[dict[str, Any]], None]]:
        return {
            'installation': self._handle_installation,
            'installation_repositories': self._handle_installation_repositories,
            'pull_request': self._handle_pull_request,
            'pull_request_review_comment': self._handle_review_comment,
            'issue_comment': self._handle_issue_comment,
            'check_run': self._handle_checks,
            'check_suite': self._handle_checks,
            'status': self._handle_checks,
            'push': self._handle_push,
        }

    @staticmethod
    def _handle_push(payload: dict[str, Any]) -> None:
        """Announced for whoever cares, such as previews. Branch deletions
        carry an all-zero `after` and are not announced."""
        from apps.github.signals import push_received

        repo = payload.get('repository') or {}
        after = str(payload.get('after') or '')
        if payload.get('deleted') or not after.strip('0'):
            return
        head = payload.get('head_commit') or {}
        author = head.get('author') or {}
        push_received.send(
            sender=WebhookDispatcher,
            repo_full_name=repo.get('full_name') or '',
            ref=str(payload.get('ref') or ''),
            default_branch=repo.get('default_branch') or '',
            after=after,
            message=head.get('message') or '',
            author=author.get('username') or author.get('name') or '',
        )

    def _handle_installation(self, payload: dict[str, Any]) -> None:
        installation_id = (payload.get('installation') or {}).get('id')
        if not isinstance(installation_id, int):
            return
        action = payload.get('action')
        if action == 'created':
            self._stamp_repos(installation_id, payload.get('repositories'))
        elif action in ('deleted', 'suspend'):
            cleared = ProjectLookup.clear_installation_id(installation_id)
            if cleared:
                logger.info(
                    'installation.%s — cleared %s rows for id=%s',
                    action, cleared, installation_id,
                )

    def _handle_installation_repositories(
        self, payload: dict[str, Any],
    ) -> None:
        installation_id = (payload.get('installation') or {}).get('id')
        if not isinstance(installation_id, int):
            return
        action = payload.get('action')
        if action == 'added':
            self._stamp_repos(
                installation_id, payload.get('repositories_added'),
            )
        elif action == 'removed':
            repos = _full_names(payload.get('repositories_removed'))
            if not repos:
                return
            cleared = ProjectLookup.clear_installation_id(
                installation_id, repo_full_names=repos,
            )
            if cleared:
                logger.info(
                    'installation_repositories.removed — cleared %s rows '
                    'for id=%s, repos=%s',
                    cleared, installation_id, repos,
                )

    @staticmethod
    def _stamp_repos(
        installation_id: int, repos: list[dict[str, Any]] | None,
    ) -> None:
        for repo in repos or []:
            repo_full_name = (repo or {}).get('full_name') or ''
            updated = ProjectLookup.set_installation_id(
                repo_full_name, installation_id,
            )
            if updated:
                logger.info(
                    'installation stamp — %s rows for %s with id=%s',
                    updated, repo_full_name, installation_id,
                )
        from apps.github.signals import app_covers_repos

        app_covers_repos.send(
            sender=WebhookDispatcher,
            installation_id=installation_id,
            repo_full_names=_full_names(repos),
        )

    def _resolve_pr(self, payload: dict[str, Any]) -> PullRequest | None:
        repo = (payload.get('repository') or {}).get('full_name', '')
        project = ProjectLookup.by_repo_full_name(repo)
        if project is None:
            logger.info('webhook for unknown repo %s — ignored', repo)
            return None

        pr_info = payload.get('pull_request') or {}
        if not pr_info:
            issue = payload.get('issue') or {}
            if 'pull_request' not in issue:
                return None
            pr_number = issue.get('number')
            head_branch = ''
            head_sha = ''
        else:
            pr_number = pr_info.get('number')
            head = pr_info.get('head') or {}
            head_branch = head.get('ref', '') or ''
            head_sha = head.get('sha', '') or ''

        if not pr_number:
            return None

        pr = PullRequestService.get_or_create(
            project=project,
            pr_number=pr_number,
            repo_full_name=repo,
            head_branch=head_branch,
        )
        if head_sha and pr.head_sha != head_sha:
            pr.head_sha = head_sha
            pr.save(update_fields=['head_sha', 'updated_at'])
        return pr

    def _handle_pull_request(self, payload: dict[str, Any]) -> None:
        pr = self._resolve_pr(payload)
        if pr is None:
            return
        action = payload.get('action', '')
        pr_info = payload.get('pull_request') or {}
        update_fields: list[str] = []
        just_merged = False
        if action == 'closed':
            if pr_info.get('merged'):
                pr.status = PullRequestStatus.MERGED
                pr.merged_at = self._parse_dt(pr_info.get('merged_at')) or timezone.now()
                update_fields.extend(['status', 'merged_at'])
                just_merged = True
            else:
                pr.status = PullRequestStatus.CLOSED
                pr.closed_at = timezone.now()
                update_fields.extend(['status', 'closed_at'])
        elif action in ('opened', 'reopened', 'synchronize', 'ready_for_review'):
            pr.status = (
                PullRequestStatus.DRAFT if pr_info.get('draft')
                else PullRequestStatus.OPEN
            )
            update_fields.append('status')
        if update_fields:
            update_fields.append('updated_at')
            pr.save(update_fields=update_fields)
            # Opened, pushed to, merged: the work that happens in an
            # editor and reaches us only as a pull request moving.
            self._stamp_author(pr)
        if just_merged:
            self._mark_notes_addressed(pr)
            from apps.github.services.merged_ticket import MergedTicket

            # Merged on GitHub itself: the ticket follows, as merging here closes it.
            MergedTicket.follow_github(pr)
        if action == 'closed':
            self._announce_closed(pr)
        if action == 'synchronize' and pr.task_id:
            from apps.github.services.code_review import ReviewFreshness

            # Pushed to after the review approved it: the new commits are reviewed before it can close or merge.
            ReviewFreshness.review_again_if_stale(pr.task, pr)
        self._refresh_checks(pr)

    def _handle_checks(self, payload: dict[str, Any]) -> None:
        """A check started, finished or reported a status: every open pull
        request on that commit or branch is read again."""
        repo = (payload.get('repository') or {}).get('full_name') or ''
        if not repo:
            return
        item = payload.get('check_run') or payload.get('check_suite') or {}
        suite = item.get('check_suite') or item
        numbers = [pull.get('number') for pull in item.get('pull_requests') or [] if pull.get('number')]
        branches = [suite.get('head_branch')] if suite.get('head_branch') else []
        branches += [branch.get('name') for branch in payload.get('branches') or [] if branch.get('name')]
        sha = item.get('head_sha') or payload.get('sha') or ''
        match = Q(pr_number__in=numbers) | Q(head_branch__in=branches)
        if sha:
            match |= Q(head_sha=sha)
        open_prs = PullRequest.objects.filter(
            match, repo_full_name=repo, status__in=[PullRequestStatus.OPEN, PullRequestStatus.DRAFT],
        )
        for pr in open_prs:
            self._refresh_checks(pr)

    @staticmethod
    def _announce_closed(pr: PullRequest) -> None:
        """For whoever cares, such as a branch's feature environment, once the row is written."""
        from apps.github.signals import pull_request_closed

        transaction.on_commit(lambda: pull_request_closed.send(
            sender=WebhookDispatcher, repo_full_name=pr.repo_full_name, head_branch=pr.head_branch,
        ))

    @staticmethod
    def _refresh_checks(pr: PullRequest) -> None:
        """Out of the webhook's reply: reading GitHub takes a few calls."""
        from apps.github.tasks import refresh_pull_request_checks

        transaction.on_commit(lambda: refresh_pull_request_checks.delay(str(pr.pk)))

    @staticmethod
    def _stamp_author(pr: PullRequest) -> None:
        """Whose work a pull request is: the assignee of the ticket it
        was opened for. GitHub names an author we cannot match to an
        account — the login is theirs, the row is ours — and the ticket
        is the link the rest of the product already trusts."""
        from apps.organizations.services import MemberActivityStamp

        assignee_id = getattr(pr.task, 'assignee_user_id', None)
        if assignee_id is None:
            return
        MemberActivityStamp().record(
            user=assignee_id, project=pr.project, at=timezone.now(),
        )

    @staticmethod
    def _mark_notes_addressed(pr: PullRequest) -> None:
        """Advance any notes linked to this PR's task to `addressed`.
        Branch-name convention (TaskLinkage) resolves the task. Failures
        here never poison the webhook ack — the PR row has already been
        persisted above."""
        from apps.projects.services import NotesAddressedByMergeService

        try:
            NotesAddressedByMergeService.run(pr)
        except Exception:
            logger.exception(
                'notes-addressed hook failed for pr=%s/%s',
                pr.repo_full_name, pr.pr_number,
            )

    def _handle_review_comment(self, payload: dict[str, Any]) -> None:
        if payload.get('action') != 'created':
            return
        pr = self._resolve_pr(payload)
        if pr is None:
            return
        comment = payload.get('comment') or {}
        github_id = comment.get('id')
        if not github_id:
            return
        reply_to = None
        in_reply_to = comment.get('in_reply_to_id')
        if in_reply_to:
            reply_to = ReviewComment.objects.filter(
                github_comment_id=in_reply_to,
            ).first()
        self._persist_comment(pr, comment, github_id, reply_to=reply_to)

    def _handle_issue_comment(self, payload: dict[str, Any]) -> None:
        if payload.get('action') != 'created':
            return
        issue = payload.get('issue') or {}
        if 'pull_request' not in issue:
            return
        pr = self._resolve_pr(payload)
        if pr is None:
            return
        comment = payload.get('comment') or {}
        github_id = comment.get('id')
        if not github_id:
            return
        self._persist_comment(pr, comment, github_id)
        # If the comment came from someone other than Lars, enqueue a
        # reply pass. It reads the thread, and the repository the
        # thread is about, before answering. Kept off the webhook's
        # hot path — Celery, so signature verification returns 202
        # immediately.
        self._maybe_enqueue_reply(pr, comment)

    @staticmethod
    def _maybe_enqueue_reply(
        pr: PullRequest, comment: dict[str, Any],
    ) -> None:
        author = ((comment.get('user') or {}).get('login') or '').strip()
        if not author:
            return
        # Lazy-imported so `apps.github.services` doesn't take a
        # module-import dep on the reviewer, which imports back
        # into the sprints app etc.
        from services.developer.review.config import ReviewConfig

        from apps.github.services.code_review import ReviewDispatch, ReviewTarget

        if author == ReviewConfig.from_settings().bot_login:
            # Lars replying to himself in a loop is the failure mode
            # we're most afraid of here. Skip his own comments.
            return
        task = ReviewTarget.for_pull_request(pr.project_id, pr.pr_number)
        if task is None:
            # A pull request no ticket owns. Lars has no standing to
            # answer on it and no context to answer with.
            return
        ReviewDispatch.reply(task)

    @staticmethod
    def _persist_comment(
        pr: PullRequest,
        comment: dict[str, Any],
        github_id: int,
        *,
        reply_to: ReviewComment | None = None,
    ) -> None:
        try:
            with transaction.atomic():
                ReviewComment.objects.create(
                    pull_request=pr,
                    role=CommentRole.USER,
                    body=comment.get('body', '') or '',
                    source=CommentSource.WEBHOOK,
                    reply_to=reply_to,
                    github_comment_id=github_id,
                    posted_at=WebhookDispatcher._parse_dt(comment.get('created_at')) or timezone.now(),
                )
        except IntegrityError:
            return
        # Answering a review is the other half of the conversation the
        # reviewer starts, and on a quiet week it can be all of it.
        WebhookDispatcher._stamp_author(pr)

    @staticmethod
    def _parse_dt(value: str | None) -> datetime | None:
        if not value:
            return None
        try:
            return datetime.fromisoformat(value.replace('Z', '+00:00')).astimezone(dt_timezone.utc)
        except ValueError:
            return None


def _full_names(repos: list[dict[str, Any]] | None) -> list[str]:
    if not repos:
        return []
    return [
        (repo or {}).get('full_name') or ''
        for repo in repos
        if (repo or {}).get('full_name')
    ]
