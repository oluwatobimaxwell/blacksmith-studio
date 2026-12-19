"""`BackendLinks` — the way to reach a backend, by where it runs."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.studio_apps.proxying.backend_link import BackendLink
from apps.studio_apps.proxying.http_backend_link import HttpBackendLink
from apps.studio_apps.proxying.tunnel_backend_link import TunnelBackendLink

if TYPE_CHECKING:
    from apps.studio_apps.models import AppBackend

__all__ = ['BackendLinks']


class BackendLinks:
    """Studio hosts an uploaded app's backend; a dev install's runs on its developer's machine."""

    @staticmethod
    def of(backend: AppBackend) -> BackendLink:
        return TunnelBackendLink() if backend.installation.app.is_in_development else HttpBackendLink()
