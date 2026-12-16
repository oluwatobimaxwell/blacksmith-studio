from __future__ import annotations

from dataclasses import dataclass, field

__all__ = ['InviteWording']


@dataclass(frozen=True)
class InviteWording:
    """What an invite email says it is for."""

    subject: str
    template: str = 'organizations/email/enrollment_invite.html'
    context: dict = field(default_factory=dict)
