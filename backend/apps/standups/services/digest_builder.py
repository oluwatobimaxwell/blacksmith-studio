"""`DigestBuilder` — turns a day's `DeveloperDailySummary` rows into the
context dict the team digest renders from.

One shape: every developer's summary flattened under the org, carrying
`next_up` alongside `shipped`/`blocked` so a teammate reading the
roll-up can see what each person is picking up and avoid colliding with
it. The per-developer personal recap this used to also build is gone —
each developer now reads their own row inside the team roll-up.

Pure read + reshape — no dispatch, no side effects — so the tasks stay
thin and this stays unit-testable.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from apps.standups.models import DeveloperDailySummary


class DigestBuilder:
    def team_digest(
        self, *, organization, summary_date: date,
    ) -> dict[str, Any]:
        """The whole org's roll-up context. Always returned — on a quiet
        day `rows` is empty and `developer_count` is 0, so the digest can
        still tell the admin the team had no activity rather than going
        silent. The caller decides whether the org warrants a send."""
        rows = self._rows(organization, summary_date)
        return {
            'date': summary_date.isoformat(),
            'org_id': str(organization.id),
            'org_name': organization.name,
            'developer_count': len({r.user_id for r in rows}),
            'rows': [self._team_row(s) for s in rows],
        }

    # ── internals ────────────────────────────────────────────────────

    @staticmethod
    def _rows(organization, summary_date: date):
        return list(
            DeveloperDailySummary.objects
            .select_related('user', 'project')
            .filter(organization=organization, summary_date=summary_date)
            .order_by('user_id', 'project__name')
        )

    @staticmethod
    def _team_row(summary: DeveloperDailySummary) -> dict[str, Any]:
        user = summary.user
        name = user.get_full_name() or user.email
        return {
            'developer_id': str(user.pk),
            'developer_name': name,
            'project_id': str(summary.project_id),
            'project_name': summary.project.name,
            'shipped': summary.shipped,
            'blocked': summary.blocked,
            'next_up': summary.next_up,
            'stats_line': _stat_line(summary.source_stats or {}),
        }


# (count key, singular label, plural label) — rendered in this order,
# zero counts omitted, joined with " · " into the email's stats line.
_STAT_LABELS = [
    ('prs_merged', 'PR merged', 'PRs merged'),
    ('tasks_completed', 'task done', 'tasks done'),
    ('prs_opened', 'PR opened', 'PRs opened'),
    ('review_comments', 'review reply', 'review replies'),
]


def _stat_line(stats: dict[str, Any]) -> str:
    """Compact human read of the day's activity counts, e.g.
    `1 PR merged · 2 tasks done`. Empty when nothing was counted."""
    parts = []
    for key, singular, plural in _STAT_LABELS:
        n = int(stats.get(key) or 0)
        if n:
            parts.append(f'{n} {singular if n == 1 else plural}')
    return ' · '.join(parts)
