"""What a capability says when the workspace it is asked about has no
members: a personal workspace is one person's own, so nobody can be
invited to it or its projects."""

from __future__ import annotations

from utils.capabilities.result import CapabilityResult

NO_MEMBERS_REASON = 'A personal workspace is just for you, so it has no members.'


def deny_without_members() -> CapabilityResult:
    return CapabilityResult.deny(NO_MEMBERS_REASON)
