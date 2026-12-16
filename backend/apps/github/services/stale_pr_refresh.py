"""`StalePrRefreshService` — asks GitHub what it already told us.

A finished ticket whose pull request never merged is surfaced to the
apprentice as a standing warning, and a standing warning that is wrong
never goes away on its own. Local `PullRequest.status` is kept current
by the `pull_request` webhook, which is right up until a delivery is
missed — an installation added after the PR was opened, an outage, a
handler that raised. From then on the row says `open` forever and the
banner keeps asking someone to merge something they merged last week.

So the sweep closes the loop the webhook opened: for done tickets whose
PR we have not confirmed recently, fetch the real state and write it
down. Quiet by design — nothing about it is user-facing, and a healthy
repo produces no writes.
"""

from __future__ import annotations

import logging
from datetime import timedelta
from typing import Any

from django.utils import timezone

from apps.sprints.models import Task, TaskStatus
from clients.github import GithubClient, GithubClientError

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.github.services.task_linkage import TaskLinkage

__all__ = ['StalePrRefreshService']

logger = logging.getLogger('apps.github.stale_pr_refresh')


class StalePrRefreshService:
    """Re-reads pull requests behind done tickets that we have not
    confirmed lately."""

    #: How long a row may go unconfirmed before it is worth an API
    #: call. Comfortably longer than a webhook takes to arrive, so
    #: healthy deliveries are never second-guessed.
    STALE_AFTER = timedelta(minutes=30)

    #: How far back to care. A ticket finished months ago with a PR
    #: still open is not a missed webhook, it is abandoned work, and
    #: chasing it every half hour buys nothing.
    MAX_AGE = timedelta(days=30)

    #: Ceiling per run. A platform-wide webhook outage would otherwise
    #: put every unconfirmed PR into a single sweep.
    BATCH_LIMIT = 200

    def refresh_for_task(self, task: Task) -> PullRequest | None:
        """One ticket's pull request, re-read right now.

        The sweep answers eventually; the button on the "done but not
        merged" banner cannot wait for eventually — whoever just
        merged on GitHub is staring at a warning about it. Same fetch
        and same write as the sweep, with no staleness gate: the
        person clicking is the evidence the API call is worth making.

        Returns the (possibly updated) row, or `None` when the task
        has no linked pull request to ask about.
        """
        pr = task.linked_pull_request()
        if pr is None:
            return None
        self._refresh(pr, {})
        return pr

    def run(self) -> int:
        """Returns how many rows actually changed state."""
        candidates = self._candidates()
        if not candidates:
            return 0

        # One client per installation rather than per PR. Building one
        # mints a fresh installation token — a JWT sign plus a round
        # trip — and githubkit caches that on the instance, so a new
        # client per row doubles the sweep's request count.
        clients: dict[int, Any] = {}
        changed = 0
        for pr in candidates:
            if self._refresh(pr, clients):
                changed += 1
        if changed:
            logger.info('stale_pr_refresh: corrected %s row(s)', changed)
        return changed

    # ── internals ────────────────────────────────────────────────────
    def _candidates(self) -> list[PullRequest]:
        """Unconfirmed pull requests behind recently-finished tickets.

        Goes through `TaskLinkage` rather than `PullRequest.task`
        alone: a PR linked by hand never gets the FK, and those are
        exactly the ones whose webhook was most likely never wired up
        in the first place.
        """
        now = timezone.now()
        tasks = list(
            Task.objects
            .filter(
                status=TaskStatus.DONE,
                completed_at__gte=now - self.MAX_AGE,
            )
            .exclude(github_pr_number=None)
            .select_related('sprint')
            .order_by('completed_at')[: self.BATCH_LIMIT]
        )
        clause = TaskLinkage.match_clause(tasks)
        if clause is None:
            return []

        candidates = list(
            PullRequest.objects
            .filter(clause)
            # `merged` is the answer we are looking for, and `closed`
            # is the other terminal one: a PR abandoned behind a done
            # ticket is a workflow gap, not a delivery we missed, and
            # re-asking GitHub about it every half hour for a month
            # buys the same answer some 1,400 times.
            .exclude(status__in=(
                PullRequestStatus.MERGED, PullRequestStatus.CLOSED,
            ))
            .filter(updated_at__lt=now - self.STALE_AFTER)
            .select_related('project')[: self.BATCH_LIMIT + 1]
        )
        if len(candidates) > self.BATCH_LIMIT:
            # Said out loud rather than trimmed quietly. A run that
            # caps is the shape of a fleet-wide webhook outage, and a
            # sweep that silently covers 200 of 900 reads in the logs
            # exactly like one that covered everything.
            logger.warning(
                'stale_pr_refresh: more than %s candidates; deferring the '
                'rest to the next run', self.BATCH_LIMIT,
            )
            return candidates[: self.BATCH_LIMIT]
        return candidates

    def _refresh(self, pr: PullRequest, clients: dict) -> bool:
        """Fetch one PR and write down what GitHub says.

        Stamps `updated_at` even when nothing changed. The timestamp
        means "last time we knew this was current", so a PR that is
        genuinely still open has to record that it was checked —
        otherwise it stays stale by definition and every run picks it
        up again forever.
        """
        project = pr.project
        repo = pr.repo_full_name or project.repo_full_name
        if not repo or not project.github_installation_id:
            return False

        installation_id = project.github_installation_id
        if installation_id not in clients:
            clients[installation_id] = GithubClient.for_installation(
                installation_id,
            )

        try:
            remote = clients[installation_id].get_pull_request(
                repo, pr.pr_number,
            )
        except GithubClientError:
            # A deleted PR, a revoked installation, GitHub having a
            # bad minute. None of them are worth failing the sweep for
            # — the row keeps the state it had and the next run tries
            # again.
            logger.info(
                'stale_pr_refresh: could not read %s#%s',
                repo, pr.pr_number, exc_info=True,
            )
            return False

        status = PullRequestStatus.from_github(
            state=remote.state,
            merged=remote.merged,
            draft=remote.draft,
        )
        if status == pr.status:
            pr.save(update_fields=['updated_at'])
            return False

        pr.status = status
        fields = ['status', 'updated_at']
        if status == PullRequestStatus.MERGED and not pr.merged_at:
            pr.merged_at = timezone.now()
            fields.append('merged_at')
        if status == PullRequestStatus.CLOSED and not pr.closed_at:
            pr.closed_at = timezone.now()
            fields.append('closed_at')
        pr.save(update_fields=fields)

        logger.info(
            'stale_pr_refresh: %s#%s → %s', repo, pr.pr_number, status,
        )
        return True
