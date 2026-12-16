"""Copy helpers shared by the standups-family handlers.

`team_headline` / `team_lead_sentence` are used by both
`TeamActivityDigestNotification` (the in-app receipt) and
`MorningDigestNotification` (the email that carries the same roll-up),
so the two can't describe the same day differently.
"""

from __future__ import annotations

from typing import Any

from utils.plural import plural


def dotted(*parts: str) -> str:
    """Join the non-empty parts with the separator the digest rows use
    for `project · sprint` style trails."""
    return ' · '.join(p for p in parts if p)


def team_summary(context: dict[str, Any]) -> str:
    """The day in a phrase, with no workspace prefix — callers that
    already name the workspace compose it themselves."""
    count = int(context.get('developer_count') or 0)
    if count <= 0:
        return 'a quiet day'
    return f'{plural(count, "developer")} active yesterday'


def team_headline(context: dict[str, Any]) -> str:
    org = context.get('org_name') or 'your team'
    return f'{org}: {team_summary(context)}'


def team_lead_sentence(rows: list[dict[str, Any]]) -> str:
    """The loudest row, as one sentence — the inbox preview line."""
    if not rows:
        return ''
    lead = rows[0]
    return f'{lead["developer_name"]} — {lead["shipped"]}'
