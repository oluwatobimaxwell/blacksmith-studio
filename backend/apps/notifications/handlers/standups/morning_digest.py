"""`MorningDigestNotification` — the one morning email.

Carries what used to be four separate 07:00–08:15 sends (team activity,
unread DMs, unread docs) plus two things that had no email of their own
(overdue sprints, unclaimed work) and a single contextual AI prompt.

Context shape (from `MorningDigestService.context_for`):

    {
        'date':             'YYYY-MM-DD',
        'org_id':           '<uuid>',
        'org_name':         'Acme',
        'developer_count':  int,
        'team_rows':        [{'developer_id', 'developer_name',
                              'project_id', 'project_name', 'shipped',
                              'blocked', 'next_up', 'stats_line'}, …],
        'unclaimed_rows':   [{'task_id', 'title', 'priority', 'domain',
                              'sprint_code', 'project_id',
                              'project_name'}, …],
        'unclaimed_total':  int,
        'overdue_rows':     [{'sprint_id', 'sprint_code', 'project_id',
                              'project_name', 'days_over',
                              'open_count'}, …],
        'dm_rows':          [{'agent_slug', 'agent_label',
                              'unread_count', 'preview',
                              'conversation_id', 'project_id'}, …],
        'doc_rows':         [{…serialise_for_digest…}],
        'ai_prompt':        {'text', 'cta_label', 'cta_url',
                             'agent_slug'} or None,
    }

Its own `DIGEST` category rather than one of the four it folds in —
otherwise muting "Reviews & growth" would silently kill someone's DM
and doc digest too. Deduped on `<org_id>:<date>` so a user in two orgs
gets one digest per org rather than one swallowing the other.
"""

from __future__ import annotations

from datetime import date
from typing import Any

from django.template.loader import render_to_string

from utils.plural import plural

from apps.notifications.enums import NotificationCategory, NotificationEvent
from apps.notifications.utils.links import (
    app_base,
    notifications_inbox_url,
)
from apps.notifications.utils.project_urls import ProjectUrls
from apps.notifications.utils.payloads import NotificationPayload
from apps.notifications.handlers.base import BaseNotification
from apps.notifications.handlers.registry import register_handler
from apps.notifications.handlers.standups.helpers import dotted, team_lead_sentence, team_summary


@register_handler
class MorningDigestNotification(BaseNotification):
    event = NotificationEvent.MORNING_DIGEST
    category = NotificationCategory.DIGEST

    @classmethod
    def prerender(cls, *, user, context: dict[str, Any]) -> dict[str, str]:
        return {
            'title': _headline(context),
            'body': _summary_sentence(context),
            'action_url': _cta_url(context),
        }

    def render(self) -> NotificationPayload:
        headline = _headline(self.context)
        cta_url = _cta_url(self.context)
        html = render_to_string(
            'notifications/email/morning_digest.html',
            {
                'headline': headline,
                'digest_date': _digest_date(self.context),
                'lede': _lede(self.context),
                'org_name': self.context.get('org_name') or 'your team',
                'team_section': _team_section(self.context, self.user),
                'unclaimed_section': _unclaimed_section(self.context),
                'unclaimed_count': int(self.context.get('unclaimed_total') or 0),
                'unclaimed_note': _unclaimed_note(self.context),
                'overdue_section': _overdue_section(self.context),
                'dm_section': _dm_section(self.context),
                'doc_section': _doc_section(self.context),
                'ai_prompt': self.context.get('ai_prompt'),
                'site_url': self.context.get('site_url') or app_base(),
            },
        )
        return NotificationPayload(
            email_subject=headline,
            email_html=html,
            in_app_title=self.receipt.title,
            in_app_body=self.receipt.body,
            action_url=cta_url,
        )


def _headline(context: dict[str, Any]) -> str:
    """Leads with the thing most worth acting on. Overdue work beats
    unclaimed work beats a plain activity count, so the subject line
    reflects why this particular morning matters.

    Prefixed with the workspace — not a project, since the digest is
    org-scoped and routinely spans several. Someone in two workspaces
    gets two digests a morning (dedupe is per org), and without the
    prefix the two are indistinguishable in the inbox.
    """
    org = context.get('org_name') or 'Your team'

    overdue = context.get('overdue_rows') or []
    if overdue:
        code = overdue[0].get('sprint_code') or 'A sprint'
        return dotted(org, f'{code} is overdue')

    unclaimed = int(context.get('unclaimed_total') or 0)
    if unclaimed:
        return dotted(org, f'{plural(unclaimed, "task")} up for grabs')

    return dotted(org, team_summary(context))


def _summary_sentence(context: dict[str, Any]) -> str:
    """Inbox preview — a compact tally of what's inside."""
    parts = [team_lead_sentence(context.get('team_rows') or [])]

    dm_total = sum(
        int(r.get('unread_count') or 0) for r in context.get('dm_rows') or []
    )
    if dm_total:
        parts.append(f'{plural(dm_total, "unread message")}.')

    doc_total = len(context.get('doc_rows') or [])
    if doc_total:
        parts.append(f'{plural(doc_total, "doc")} waiting.')

    return ' '.join(p for p in parts if p) or 'Your morning digest is ready.'


def _digest_date(context: dict[str, Any]) -> str:
    """`Monday, 27 July` — the eyebrow. Grounds the digest in the day
    it covers, which the old version only implied."""
    raw = context.get('date') or ''
    try:
        return date.fromisoformat(raw).strftime('%A, %-d %B')
    except ValueError:
        return 'Your morning'


def _lede(context: dict[str, Any]) -> str:
    """One sentence under the headline. Names the day's shape so the
    reader knows what they're about to scan."""
    org = context.get('org_name') or 'your team'
    # (count, noun, trailing phrase) — `plural` pluralises the noun
    # only, so the phrase has to stay out of it.
    counts = [
        (len(context.get('overdue_rows') or []), 'sprint', 'running late'),
        (int(context.get('unclaimed_total') or 0), 'task', 'up for grabs'),
        (
            sum(
                int(r.get('unread_count') or 0)
                for r in context.get('dm_rows') or []
            ),
            'unread message',
            '',
        ),
        (len(context.get('doc_rows') or []), 'doc', 'to read'),
    ]
    pending = [
        ' '.join(p for p in (plural(n, noun), phrase) if p)
        for n, noun, phrase in counts if n
    ]
    if not pending:
        return f'A clean morning at {org} — nothing waiting on you.'
    if len(pending) == 1:
        return f'One thing waiting on you at {org}: {pending[0]}.'
    return (
        f'Waiting on you at {org}: '
        f'{", ".join(pending[:-1])} and {pending[-1]}.'
    )


def _team_section(context: dict[str, Any], user) -> list[dict[str, str]]:
    """The roll-up, one row per developer × project. The reader's own
    row is marked so they can find themselves in a long list."""
    me = str(user.pk)
    rows = []
    for row in context.get('team_rows') or []:
        name = row.get('developer_name') or 'A teammate'
        if row.get('developer_id') == me:
            name = f'{name} (you)'
        rows.append({
            'title': dotted(name, row.get('project_name') or ''),
            'meta': _team_meta(row),
            'note': _blocked_note(row),
        })
    return rows


def _team_meta(row: dict[str, Any]) -> str:
    """What they shipped, then what they're picking up. `next_up` is
    claimed work, so it reads as "don't collide with this", not as a
    queue to pull from. The blocker gets its own line — see
    `_blocked_note`."""
    shipped = (row.get('shipped') or '').strip()
    next_up = (row.get('next_up') or '').strip()
    stats = (row.get('stats_line') or '').strip()

    lead = dotted(shipped, stats)
    if next_up:
        return dotted(lead, f'Next up: {next_up}')
    return lead


def _blocked_note(row: dict[str, Any]) -> str:
    blocked = (row.get('blocked') or '').strip()
    return f'Blocked on {blocked}' if blocked else ''


def _unclaimed_section(context: dict[str, Any]) -> list[dict[str, str]]:
    return [
        {
            'title': row.get('title') or 'Untitled task',
            'meta': dotted(
                (row.get('priority') or '').title(),
                row.get('project_name') or '',
                row.get('sprint_code') or '',
            ),
        }
        for row in context.get('unclaimed_rows') or []
    ]


def _unclaimed_note(context: dict[str, Any]) -> str:
    """Names what the list is leaving out. A truncated list with no
    note reads as "this is everything", which it usually isn't."""
    total = int(context.get('unclaimed_total') or 0)
    shown = len(context.get('unclaimed_rows') or [])
    extra = max(0, total - shown)
    if extra <= 0:
        return ''
    return f'+{extra} more unclaimed on the board.'


def _overdue_section(context: dict[str, Any]) -> list[dict[str, str]]:
    return [
        {
            'title': dotted(
                row.get('sprint_code') or 'Sprint',
                row.get('project_name') or '',
            ),
            'meta': dotted(
                f'{plural(int(row.get("days_over") or 0), "day")} past its '
                f'end date',
                f'{plural(int(row.get("open_count") or 0), "task")} still open',
            ),
        }
        for row in context.get('overdue_rows') or []
    ]


def _dm_section(context: dict[str, Any]) -> list[dict[str, str]]:
    return [
        {
            'title': dotted(
                row.get('agent_label') or 'A teammate',
                plural(int(row.get('unread_count') or 0), 'new message'),
            ),
            'meta': row.get('preview') or '',
        }
        for row in context.get('dm_rows') or []
    ]


def _doc_section(context: dict[str, Any]) -> list[dict[str, str]]:
    return [
        {
            'title': row.get('title') or row.get('kind_label') or 'A doc',
            'meta': dotted(
                row.get('kind_label') or '',
                row.get('agent_label') or '',
                row.get('project_name') or '',
            ),
        }
        for row in context.get('doc_rows') or []
    ]


def _cta_url(context: dict[str, Any]) -> str:
    """Prefers the project the digest is loudest about; falls back to
    the inbox when nothing in it is project-scoped."""
    workspace_id = str(context.get('org_id') or '')
    project_id = str(context.get('primary_project_id') or '')
    if workspace_id and project_id:
        return ProjectUrls.for_id(project_id).home()
    return notifications_inbox_url()
