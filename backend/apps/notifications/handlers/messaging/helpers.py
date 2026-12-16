"""Shared lookup + summary helpers used by every channel/DM handler."""

from __future__ import annotations

import re
from datetime import datetime

# Slugs that, when used as `@<slug>` in an agent's reply, signal that
# the agent meant to address the apprentice (the human in the loop)
# specifically. Falls back to the user's first_name if it's set.
_APPRENTICE_SLUGS: frozenset[str] = frozenset({'apprentice', 'you', 'me', 'user'})

# Mirror of `apps.ai.services.agent_router.mentions._MENTION_RE` but
# kept here so notifications doesn't import the router internals.
_MENTION_RE = re.compile(
    r'(?:^|[^A-Za-z0-9_])@([A-Za-z][A-Za-z0-9_-]{0,63})\b',
)


def mentions_apprentice(text: str, *, first_name: str = '') -> bool:
    """True when `text` contains an `@apprentice` / `@you` / `@me`
    style mention, or `@<first_name>` if a first name is supplied.

    The mention parser is intentionally loose — the trigger site
    decides whether to dispatch by combining this with read-state."""
    if not text:
        return False
    slugs = {m.group(1).lower() for m in _MENTION_RE.finditer(text)}
    if slugs & _APPRENTICE_SLUGS:
        return True
    if first_name and first_name.lower() in slugs:
        return True
    return False


def fetch_conversation(conversation_id):
    if not conversation_id:
        return None
    from apps.ai.models import Conversation  # cycle-safe

    return (
        Conversation.objects
        .filter(pk=conversation_id)
        .select_related('project__organization')
        .first()
    )


def conversation_label(conversation) -> str:
    if conversation is None:
        return 'a channel'
    return conversation.title or conversation.topic[:60] or 'a channel'


def conversation_url(conversation_id, project_id: str = '') -> str:
    """Best-effort FE URL for a channel/DM. Project-scoped when we
    have the project_id; falls back to the generic conversation
    route otherwise."""
    from apps.notifications.utils.links import app_base
    from apps.notifications.utils.project_urls import ProjectUrls
    if project_id:
        return ProjectUrls.for_id(project_id).conversation(conversation_id)
    return f'{app_base()}/conversations/{conversation_id}'


def channel_mention_summary_rows(
    *, conversation, sender_label: str,
) -> list[dict]:
    rows: list[dict] = [
        {'label': 'Where', 'value': conversation_label(conversation), 'mono': False},
    ]
    if sender_label:
        rows.append({'label': 'From', 'value': sender_label, 'mono': False})
    if conversation is not None and conversation.project_id:
        # Use the project name when prefetched; otherwise fall back to
        # the FK id so the summary still says something.
        try:
            project_name = conversation.project.name
        except Exception:
            project_name = ''
        if project_name:
            rows.append({
                'label': 'Project', 'value': project_name, 'mono': False,
            })
    return rows


def digest_subject_id(when: datetime) -> str:
    """Date-bucketed dedupe key for the daily DM digest. The same
    user can dispatch the digest twice the same day (sweep retry,
    manual fire) and the unique constraint catches it."""
    return when.strftime('%Y-%m-%d')
