"""`GrantStore` — minting, hashing and ending the tokens a sandbox holds."""

from __future__ import annotations

from datetime import datetime, timedelta

from django.utils import timezone

from utils.secret_token import SecretToken

from apps.sandboxes.models.sandbox_grant import SandboxGrant

__all__ = ['GrantStore']


class GrantStore:
    """What the git and model grants share. Each gate's store adds how its
    grant is made and found; the token scheme is decided here, once."""

    #: Longer than a run may take, so a grant never runs out mid-run, and
    #: short enough that a leaked one is soon worthless.
    LIFETIME = timedelta(hours=2)

    @staticmethod
    def mint() -> tuple[str, str]:
        """A new token, and the hash that is all the table keeps of it."""
        return SecretToken.mint()

    @classmethod
    def expiry(cls) -> datetime:
        return timezone.now() + cls.LIFETIME

    @staticmethod
    def hash(token: str) -> str:
        return SecretToken.hash(token)

    @staticmethod
    def revoke(grant: SandboxGrant) -> None:
        if grant.revoked_at is None:
            grant.revoked_at = timezone.now()
            grant.save(update_fields=['revoked_at', 'updated_at'])
