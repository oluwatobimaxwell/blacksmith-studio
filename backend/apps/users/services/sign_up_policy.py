"""`SignUpPolicy`: who may make a new account. Anyone on our cloud; on a self-hosted instance, only someone with a
standing invitation to one of its workspaces."""

from __future__ import annotations

from utils.instance import Instance

#: What someone without an invitation is told on a self-hosted instance.
INVITE_ONLY_MESSAGE = 'This Blacksmith Studio is invite-only. Ask an admin to invite you, then use the link in the email.'


class SignUpPolicy:
    @staticmethod
    def is_invite_only() -> bool:
        return Instance.is_self_hosted()

    @classmethod
    def allows(cls, email: str) -> bool:
        if not cls.is_invite_only():
            return True
        from apps.organizations.models import Enrollment

        return Enrollment.objects.filter(Enrollment.standing_invite(), invited_email__iexact=email).exists()
