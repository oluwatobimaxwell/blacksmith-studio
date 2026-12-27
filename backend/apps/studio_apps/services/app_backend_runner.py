"""`AppBackendRunner` — starting and stopping the container an installation's hosted backend runs in."""

from __future__ import annotations

import logging
import os

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from services.developer.container import ContainerError, ContainerHandle, ContainerSpec, LauncherEngine
from services.developer.container.launcher_engine import URL_VAR
from services.developer.container.ref import ID_LABEL, ROLE_LABEL

from apps.studio_apps.models import AppBackend, AppInstallation, BackendState, InstallationStatus
from apps.studio_apps.services.app_event_delivery import AppEventDelivery

logger = logging.getLogger(__name__)

__all__ = ['AppBackendRunner']


class AppBackendRunner:
    """Through the launcher, as the `app-server` role: the launcher decides the image, limits and network. An active
    installation whose version has a server keeps one running on that version; any other has none. Run on the worker
    that holds the launcher's address."""

    #: The launcher's name for it: it marks these apart from sandboxes, so nothing that sweeps sandboxes takes them.
    ROLE = 'app-server'

    def __init__(self, engine: LauncherEngine | None = None) -> None:
        self._engine = engine or LauncherEngine()

    @staticmethod
    def schedule(installation: AppInstallation) -> None:
        """Brings its backend in line once the change that called this is saved: on the worker with the launcher,
        never in the request."""
        from apps.studio_apps.tasks import bring_up_backend

        installation_id = str(installation.pk)
        transaction.on_commit(lambda: bring_up_backend.delay(installation_id=installation_id))

    @staticmethod
    def is_available() -> bool:
        """Whether hosted backends run here: switched on, and this worker can reach the launcher they need."""
        return settings.APP_BACKENDS_ENABLED and bool(os.environ.get(URL_VAR))

    def bring_up(self, installation: AppInstallation) -> AppBackend | None:
        """Its backend running on its version, started when it is not; none, and any old one stopped, when it should
        have none. A dev install's backend runs on its developer's machine, never here."""
        if installation.app.is_in_development:
            return None
        backend = AppBackend.objects.filter(installation=installation).first()
        if not self.wants_backend(installation):
            if backend:
                self._retire(backend)
            return None
        if backend and self._is_up(backend, installation):
            return backend
        return self._start(backend or AppBackend(installation=installation, version=installation.version))

    def stop(self, backend: AppBackend) -> None:
        if backend.container_id:
            self._engine.remove(ContainerHandle(id=backend.container_id, name=backend.ref, endpoint=backend.endpoint))
        backend.state = BackendState.STOPPED
        backend.container_id = backend.endpoint = backend.secret_hash = ''
        backend.save(update_fields=['state', 'container_id', 'endpoint', 'secret_hash', 'updated_at'])

    def _retire(self, backend: AppBackend) -> None:
        """Stopped for good, after it is sent what is waiting, such as its app's removal."""
        AppEventDelivery().deliver(backend.installation_id)
        self.stop(backend)

    @staticmethod
    def wants_backend(installation: AppInstallation) -> bool:
        return bool(
            installation.status == InstallationStatus.ACTIVE
            and installation.version
            and installation.version.declared.server
        )

    def _is_up(self, backend: AppBackend, installation: AppInstallation) -> bool:
        """Running its installation's version, in a container the launcher still has."""
        if backend.state != BackendState.RUNNING or backend.version_id != installation.version_id:
            return False
        return any(found.id == backend.container_id for found in self._engine.find(ID_LABEL, backend.ref))

    def _start(self, backend: AppBackend) -> AppBackend:
        if backend.container_id:
            self.stop(backend)
        backend.version = backend.installation.version
        backend.state = BackendState.STARTING
        backend.message = ''
        token = backend.new_token()
        backend.save()
        spec = ContainerSpec(
            name=backend.ref,
            labels=((ID_LABEL, backend.ref), (ROLE_LABEL, self.ROLE)),
            sidecar_token=token,
        )
        try:
            handle = self._engine.create(spec)
        except ContainerError as exc:
            logger.warning('app backend %s did not start: %s', backend.pk, exc)
            backend.state = BackendState.FAILED
            backend.message = 'Its backend could not be started. Studio tries again in a few minutes.'
            backend.save(update_fields=['state', 'message', 'updated_at'])
            return backend
        backend.container_id = handle.id
        backend.endpoint = handle.endpoint
        backend.state = BackendState.RUNNING
        backend.started_at = timezone.now()
        backend.save(update_fields=['container_id', 'endpoint', 'state', 'started_at', 'updated_at'])
        return backend
