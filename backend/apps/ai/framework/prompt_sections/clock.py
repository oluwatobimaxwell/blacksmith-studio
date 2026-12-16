"""Renders the current date / time on every turn.

Agents need temporal context to reason about deadlines, what "today"
and "tomorrow" mean, time-of-day-appropriate greetings, sprint
schedules, etc. The block is shown in the user's timezone when known,
UTC otherwise.

The time is quantised to `BUCKET_MINUTES` rather than rendered to the
exact minute, because this block sits in the *cached* system prompt.
Prompt caching is a strict prefix match, so a value that changes every
minute invalidates the whole prefix — the system prompt and every
message behind it — on every turn, and nothing is ever read back.

The bucket is sized to the cache TTL on purpose. Two requests inside
the same window see an identical prompt and hit the cache; two
requests in different windows would have missed anyway, because the
entry has expired. Quantising to the TTL therefore costs no cache hit
that was available, and buys back all of them.

The visible cost is that the displayed time can lag reality by up to
one bucket. That is immaterial for the reasoning this block exists to
support — deadlines, "today", greetings — and is stated in the block
so an agent asked the exact time knows not to trust the minutes.
"""

from __future__ import annotations

from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from django.utils import timezone

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection

# Matches Anthropic's default `ephemeral` cache TTL. Keep the two in
# step: a bucket longer than the TTL costs precision for nothing, and
# a shorter one reintroduces the misses this exists to prevent.
BUCKET_MINUTES = 5


def _bucket(moment):
    """Floor to the start of the current bucket."""
    return moment.replace(
        minute=(moment.minute // BUCKET_MINUTES) * BUCKET_MINUTES,
        second=0,
        microsecond=0,
    )


class CurrentTimeSection(PromptSection):
    def render(self, ctx: AgentContext) -> str:
        now_utc = _bucket(timezone.now())
        tz_name = (getattr(ctx.user, 'timezone', '') or '').strip() or 'UTC'
        try:
            tz = ZoneInfo(tz_name)
        except (ZoneInfoNotFoundError, ValueError):
            tz = ZoneInfo('UTC')
            tz_name = 'UTC'
        local = now_utc.astimezone(tz)
        return '\n'.join([
            'CURRENT TIME',
            f'- {local.strftime("%A, %B %d, %Y at %H:%M")} ({tz_name}).',
            f'- UTC: {now_utc.strftime("%Y-%m-%d %H:%M")} UTC.',
            f'- Accurate to within {BUCKET_MINUTES} minutes — use it '
            'for deadlines, "today" / "tomorrow" reasoning, and '
            'time-of-day-appropriate greetings, not for the exact '
            'minute.',
        ])
