"""`AppEgressCheck` — what the apps' egress proxy asks: whose backend is calling, and whether it may reach a host."""

from __future__ import annotations

from uuid import UUID

from apps.studio_apps.models import AppBackend, BackendState, InstallationStatus
from apps.uploads.services.bucket import Bucket

__all__ = ['AppEgressCheck']


class AppEgressCheck:
    """A running backend of an active app shows the proxy its id and secret, as it shows Studio; it may reach only
    the hosts its version's manifest lists in `network.connect`, matched whole, and Studio's own bucket, where the
    links Studio signs for its files point."""

    def answer(self, backend_id: str, *, secret: str | None = None, host: str | None = None) -> bool:
        """Whether it is who it says, by its secret, or may reach the host."""
        return self.knows(backend_id, secret) if secret is not None else self.allows(backend_id, host or '')

    def knows(self, backend_id: str, secret: str) -> bool:
        backend = self._running(backend_id)
        return backend is not None and backend.answers_to(secret)

    def allows(self, backend_id: str, host: str) -> bool:
        backend = self._running(backend_id)
        if backend is None:
            return False
        host = host.strip().lower()
        return host in backend.version.declared.connect or (Bucket.configured() and host in Bucket().hosts())

    @staticmethod
    def _running(backend_id: str) -> AppBackend | None:
        try:
            pk = UUID(hex=backend_id)
        except ValueError:
            return None
        return (
            AppBackend.objects.select_related('version')
            .filter(pk=pk, state=BackendState.RUNNING, installation__status=InstallationStatus.ACTIVE)
            .first()
        )
