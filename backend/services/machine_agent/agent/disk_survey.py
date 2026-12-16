"""`DiskSurvey` — what Docker takes up on the server, and what of it could go: unused images, build cache, stopped
containers, and each volume nothing uses."""

from __future__ import annotations

from typing import Any

from services.machine_agent.agent.project_labels import COMPOSE_LABEL, STACK_LABEL

__all__ = ['DiskSurvey']

#: Volumes the agent keeps for itself (its secret, the router's certificates, the registry's images): never offered.
OWN_PREFIX = 'blacksmith-'


class DiskSurvey:
    """Read in one call, `docker system df`. Images no container uses and build cache in use by nothing could go at no
    cost, as they are built or pulled again; volumes hold data, so each unused one is listed by name, size and the
    project it was made for, for a person to choose."""

    def __init__(self, docker: Any) -> None:
        self._docker = docker

    @staticmethod
    def is_own(name: str) -> bool:
        """One of the agent's own volumes, never offered and never removed."""
        return name.startswith(OWN_PREFIX)

    def survey(self, usage: dict | None = None) -> dict:
        """From `usage`, `docker system df` already read, or read now."""
        usage = usage if usage is not None else self._docker.api.df()
        images = usage.get('Images') or []
        unused = [image for image in images if not image.get('Containers')]
        cache = [entry for entry in usage.get('BuildCache') or [] if not entry.get('InUse')]
        stopped = [container for container in usage.get('Containers') or [] if container.get('State') != 'running']
        return {
            'images': {
                'count': len(images),
                'size_bytes': sum(image.get('Size') or 0 for image in images),
                'unused_count': len(unused),
                'reclaimable_bytes': sum(max((image.get('Size') or 0) - max(image.get('SharedSize') or 0, 0), 0) for image in unused),
            },
            'build_cache': {
                'size_bytes': sum(entry.get('Size') or 0 for entry in usage.get('BuildCache') or []),
                'reclaimable_bytes': sum(entry.get('Size') or 0 for entry in cache if not entry.get('Shared')),
            },
            'containers': {
                'stopped_count': len(stopped),
                'reclaimable_bytes': sum(container.get('SizeRw') or 0 for container in stopped),
            },
            'volumes': [self._volume(volume) for volume in self._unused_volumes(usage)],
        }

    def unused_volume_sizes(self, usage: dict) -> dict[str, int]:
        """Each volume nothing uses in `usage`, the agent's own left out, by name, with its size."""
        return {volume['name']: volume['size_bytes'] for volume in map(self._volume, self._unused_volumes(usage))}

    @staticmethod
    def _unused_volumes(usage: dict) -> list[dict]:
        return [
            volume for volume in usage.get('Volumes') or []
            if ((volume.get('UsageData') or {}).get('RefCount') or 0) == 0 and not DiskSurvey.is_own(volume.get('Name') or '')
        ]

    @staticmethod
    def _volume(volume: dict) -> dict:
        labels = volume.get('Labels') or {}
        return {
            'name': volume.get('Name') or '',
            'size_bytes': max((volume.get('UsageData') or {}).get('Size') or 0, 0),
            'project': labels.get(COMPOSE_LABEL) or labels.get(STACK_LABEL) or '',
            'created_at': volume.get('CreatedAt') or '',
        }
