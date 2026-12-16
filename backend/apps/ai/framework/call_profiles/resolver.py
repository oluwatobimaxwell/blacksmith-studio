"""Which profile a turn is running under."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.ai.framework.call_profiles.base import CallProfile
from apps.ai.framework.call_profiles.direct import DirectCallProfile
from apps.ai.framework.call_profiles.meeting import MeetingCallProfile
from apps.ai.framework.call_profiles.product_profiles import ProductProfiles

if TYPE_CHECKING:
    from apps.ai.framework.context import AgentContext


def profile_for(ctx: 'AgentContext') -> CallProfile:
    """Pick the profile for this turn.

    Order is the specificity order, and it matters. A lesson
    could carry an agenda one day; it would still be a lesson.
    """
    own = ProductProfiles.of(ctx)
    if own is not None:
        return own

    call = ctx.call
    if call is not None and call.is_meeting:
        return MeetingCallProfile()

    return DirectCallProfile()
