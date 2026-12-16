"""`MemberActivityBackfill` — the watermark for work already done.

`MemberActivityStamp` records activity as it happens, which leaves
every member who was working before it existed reading as `never`.
This walks the same signals backwards once, from the tables that
already hold them, and writes the same column.

Deliberately a read of history rather than a second definition of
activity: every source here is one the stamp writes from, so a member
backfilled today and a member stamped tomorrow mean the same thing.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass

from django.db.models import Max, Q
from django.db.models.functions import Coalesce, Greatest

from apps.organizations.models import Enrollment

__all__ = ['MemberActivityBackfill', 'OrgBackfill']

logger = logging.getLogger('apps.organizations.activity')

#: One statement per this many rows rather than one per member. The
#: run happens once, on every organisation at once, and an academy is
#: allowed to be big.
BATCH_SIZE = 500


@dataclass(frozen=True)
class OrgBackfill:
    """What one organisation's pass came to."""

    organization_id: object
    name: str
    #: Enrollments that had no watermark when the pass started.
    pending: int
    #: How many of them a signal was found for.
    filled: int

    @property
    def untouched(self) -> int:
        """Members with no history anywhere. They read as `never`,
        which is what they are — not everybody has started."""
        return self.pending - self.filled


class MemberActivityBackfill:
    def run(self, *, organization_id=None, commit: bool = True) -> list:
        """Fill `last_active_at` for every enrollment that has none.

        Returns one `OrgBackfill` per organisation touched, in the
        order they were walked, so a caller can report progress on a
        run that covers the whole estate.

        `commit=False` works everything out and writes nothing — the
        same numbers, so a dry run says exactly what the real one will
        do.
        """
        pending = Enrollment.objects.filter(last_active_at__isnull=True)
        if organization_id is not None:
            pending = pending.filter(organization_id=organization_id)

        results = [
            self._fill_org(org_id, name, commit=commit)
            for org_id, name in self._organizations(pending)
        ]
        total = sum(result.filled for result in results)
        if total:
            logger.info(
                'member activity backfilled for %s rows across %s orgs',
                total, len(results),
            )
        return results

    # ── one organisation at a time ───────────────────────────────────

    @staticmethod
    def _organizations(queryset) -> list[tuple]:
        """Named, because the operator running this at midnight is
        watching a list of organisations go by rather than ids."""
        return list(
            queryset
            .values_list('organization_id', 'organization__name')
            .order_by('organization__name')
            .distinct(),
        )

    def _fill_org(self, org_id, name: str, *, commit: bool) -> OrgBackfill:
        watermarks = self._watermarks(org_id)
        rows = list(
            Enrollment.objects
            .filter(organization_id=org_id, last_active_at__isnull=True)
            .only('id', 'user_id', 'last_active_at'),
        )

        found = []
        for row in rows:
            at = watermarks.get(row.user_id)
            if at is None:
                continue
            row.last_active_at = at
            found.append(row)

        if commit and found:
            Enrollment.objects.bulk_update(
                found, ['last_active_at'], batch_size=BATCH_SIZE,
            )
        return OrgBackfill(
            organization_id=org_id, name=name or str(org_id),
            pending=len(rows), filled=len(found),
        )

    def _watermarks(self, org_id) -> dict:
        """The latest of every signal, per member. One pass per source
        rather than per member: an aggregate over a whole
        organisation is one query, and the same question asked per row
        is as many queries as it has people."""
        watermarks: dict = {}
        for source in (
            self._board_work,
            self._ticket_comments,
            self._what_they_said,
            self._pull_requests,
            self._review_replies,
            self._calls,
        ):
            for user_id, at in source(org_id):
                if at is None:
                    continue
                if watermarks.get(user_id) is None or watermarks[user_id] < at:
                    watermarks[user_id] = at
        return watermarks

    # ── the same signals the stamp writes from ───────────────────────

    @staticmethod
    def _board_work(org_id):
        from apps.sprints.models import SprintEvent

        return (
            SprintEvent.objects
            .filter(
                sprint__project__organization_id=org_id,
                actor_user_id__isnull=False,
            )
            .values('actor_user_id')
            .annotate(last=Max('created_at'))
            .values_list('actor_user_id', 'last')
        )

    @staticmethod
    def _ticket_comments(org_id):
        from django.contrib.contenttypes.models import ContentType

        from apps.comments.models import Comment
        from apps.sprints.models import Task

        return (
            Comment.objects
            .filter(
                subject_type=ContentType.objects.get_for_model(Task),
                subject_id__in=Task.objects.filter(
                    sprint__project__organization_id=org_id,
                ).values('id'),
                author_user_id__isnull=False,
                deleted_at__isnull=True,
            )
            .values('author_user_id')
            .annotate(last=Max('created_at'))
            .values_list('author_user_id', 'last')
        )

    @staticmethod
    def _what_they_said(org_id):
        from apps.ai.models import Message

        return (
            Message.objects
            .filter(
                conversation__project__organization_id=org_id,
                sender_user_id__isnull=False,
                deleted_at__isnull=True,
            )
            .values('sender_user_id')
            .annotate(last=Max('created_at'))
            .values_list('sender_user_id', 'last')
        )

    @staticmethod
    def _pull_requests(org_id):
        from apps.github.models import PullRequest

        return (
            PullRequest.objects
            .filter(
                project__organization_id=org_id,
                task__assignee_user_id__isnull=False,
            )
            .values('task__assignee_user_id')
            # A pull request that was never merged still says they
            # opened it, so the floor is the open. The `Coalesce` is
            # not decoration: on SQLite and MySQL `Greatest` answers
            # NULL when any argument is NULL, so an unmerged pull
            # request would erase the date it was opened on.
            .annotate(
                last=Max(Greatest(
                    'opened_at', Coalesce('merged_at', 'opened_at'),
                )),
            )
            .values_list('task__assignee_user_id', 'last')
        )

    @staticmethod
    def _review_replies(org_id):
        from apps.github.models import CommentRole, ReviewComment

        return (
            ReviewComment.objects
            .filter(
                pull_request__project__organization_id=org_id,
                pull_request__task__assignee_user_id__isnull=False,
                role=CommentRole.USER,
            )
            .values('pull_request__task__assignee_user_id')
            .annotate(last=Max('posted_at'))
            .values_list('pull_request__task__assignee_user_id', 'last')
        )

    @staticmethod
    def _calls(org_id):
        from apps.ai.models import Call

        return (
            Call.objects
            .filter(
                Q(project__organization_id=org_id),
                user_id__isnull=False,
                ended_at__isnull=False,
            )
            .values('user_id')
            .annotate(last=Max('ended_at'))
            .values_list('user_id', 'last')
        )
