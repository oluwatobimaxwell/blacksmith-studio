"""`SessionGrants` — keeping a session's grants alive while the developer is still talking to it.

A grant lasts one lifetime (`GrantStore.LIFETIME`) from when its run started. A chat session can outlive that, and
when its grants lapse the sandbox loses the git gate, the model gate, its app tools and `gh` all at once, in the
middle of a conversation. So each message the developer sends gives the session's live grants another lifetime.
Revoked or lapsed ones stay so.
"""

from __future__ import annotations

from django.utils import timezone

from apps.sandboxes.services.grant_store import GrantStore
from apps.sandboxes.services.subject import SandboxSubject, Subject

__all__ = ['SessionGrants']


class SessionGrants:
    def keep_alive(self, subject: Subject) -> int:
        """Another lifetime for every live grant on a ticket's or a project session's sandboxes. How many were kept."""
        from apps.sandboxes.models import GitGrant, ModelGrant

        owner = SandboxSubject.of(subject).owner('sandbox__')
        if owner is None:
            return 0
        now, expires_at = timezone.now(), GrantStore.expiry()
        return sum(
            model.objects.live().filter(**owner).update(expires_at=expires_at, updated_at=now)
            for model in (GitGrant, ModelGrant)
        )
