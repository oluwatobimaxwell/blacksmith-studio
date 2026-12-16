"""Shared lookup + summary-row helpers used by every meeting-scoped
handler. Mirrors the sprints/helpers split — keeps each per-event
class focused on copy + URL."""

from __future__ import annotations

from datetime import datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError


def fetch_call(call_id):
    if not call_id:
        return None
    from apps.ai.models import Call  # cycle-safe

    return (
        Call.objects
        .filter(pk=call_id)
        .select_related('project__organization', 'conversation')
        .prefetch_related('participants')
        .first()
    )


def call_title(call) -> str:
    """Human-readable meeting label — title if set, else the
    ceremony kind, else a generic fallback."""
    if call is None:
        return 'Meeting'
    if call.title:
        return call.title
    if call.ceremony_kind:
        return call.ceremony_kind.replace('_', ' ').strip().title()
    return 'Meeting'


def format_scheduled_at(call) -> str:
    """Render `scheduled_at` in the meeting's timezone, falling back
    to UTC so we always produce a stable label."""
    if call is None or call.scheduled_at is None:
        return ''
    tz_name = (call.timezone or '').strip() or 'UTC'
    try:
        tz = ZoneInfo(tz_name)
    except ZoneInfoNotFoundError:
        tz = ZoneInfo('UTC')
        tz_name = 'UTC'
    local: datetime = call.scheduled_at.astimezone(tz)
    return f'{local.strftime("%a %b %d, %H:%M")} {tz_name}'


def agent_attendees(call) -> list[dict]:
    """List of `{agent_slug, agent_label}` for each agent participant.
    Used by the `_attendee_strip.html` partial to render the avatar
    row alongside the meeting summary."""
    if call is None:
        return []
    from apps.ai.utils.agent_identity import agent_display_label

    out: list[dict] = []
    for participant in call.participants.all():
        if not participant.is_agent:
            continue
        slug = (participant.agent_slug or '').strip().lower()
        if not slug:
            continue
        out.append({
            'agent_slug': slug,
            'agent_label': agent_display_label(slug) or slug.title(),
        })
    return out


def agent_attendee_names(call) -> str:
    """Comma-separated display names — kept for the data strip."""
    return ', '.join(a['agent_label'] for a in agent_attendees(call))


def project_repo(project) -> str:
    if project is None:
        return ''
    return (
        getattr(project, 'github_full_name', '')
        or getattr(project, 'repo_full_name', '')
        or ''
    )


def meeting_summary_rows(
    *,
    call,
    project_name: str,
    repo: str,
    include_when: bool = True,
) -> list[dict]:
    """Build the summary-panel rows used by every meeting email."""
    rows: list[dict] = []
    title = call_title(call)
    if title:
        rows.append({'label': 'Meeting', 'value': title, 'mono': False})
    if project_name:
        rows.append({'label': 'Project', 'value': project_name, 'mono': False})
    if include_when:
        when = format_scheduled_at(call)
        if when:
            rows.append({'label': 'When', 'value': when, 'mono': False})
    attendees = agent_attendee_names(call)
    if attendees:
        rows.append({'label': 'With', 'value': attendees, 'mono': False})
    if repo:
        rows.append({'label': 'Repository', 'value': repo, 'mono': True})
    return rows
