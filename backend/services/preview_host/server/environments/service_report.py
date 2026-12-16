"""One running service of an environment, described for people to read.

Environment variable names only, never their values: the values hold the
database password and the app's secret key.
"""
from __future__ import annotations

from typing import Any

from services.preview_host.server.daemon import ContainerMemory
from services.preview_host.server.naming import Labels

__all__ = ['ServiceReport']


class ServiceReport:
    """Made once per report: images are shared between containers, and
    what each one brings is looked up once."""

    def __init__(self, client: Any) -> None:
        self._client = client
        self._image_env: dict[str, set[str]] = {}

    def describe(self, container: Any) -> dict:
        labels = container.labels or {}
        attrs = container.attrs or {}
        state = attrs.get('State') or {}
        host_config = attrs.get('HostConfig') or {}
        config = attrs.get('Config') or {}
        return {
            'name': labels.get(Labels.SERVICE, ''),
            'label': labels.get(Labels.LABEL, ''),
            'kind': labels.get(Labels.KIND, ''),
            'role': labels.get(Labels.ROLE, ''),
            'image': config.get('Image', ''),
            'state': container.status,
            'health': (state.get('Health') or {}).get('Status', ''),
            'started_at': state.get('StartedAt', '') if container.status == 'running' else '',
            'restarts': int(attrs.get('RestartCount') or 0),
            'cpus': (host_config.get('NanoCpus') or 0) / 1_000_000_000,
            'memory_mb': ContainerMemory.limit_mb(container),
            'address': f'{container.name}:{labels.get(Labels.PORT, "")}'.rstrip(':'),
            'paths': [path for path in labels.get(Labels.PATHS, '').split(',') if path],
            'release': labels.get(Labels.RELEASE, ''),
            'env': self._own_env(config),
        }

    def _own_env(self, config: dict) -> list[str]:
        """The variables set for this service, not the ones its image brings."""
        names = {entry.split('=', 1)[0] for entry in config.get('Env') or []}
        return sorted(names - self._brought_by(config.get('Image', '')))

    def _brought_by(self, image: str) -> set[str]:
        if image not in self._image_env:
            try:
                env = (self._client.images.get(image).attrs.get('Config') or {}).get('Env') or []
            except Exception:
                env = []
            self._image_env[image] = {entry.split('=', 1)[0] for entry in env}
        return self._image_env[image]
