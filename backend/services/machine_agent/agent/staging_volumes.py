"""`StagingVolumes` — which of a deploy's volumes start as a copy of staging's: its named volumes, each its own, as
Docker Compose reads the project."""

from __future__ import annotations

from services.machine_agent.agent.copied_volume import CopiedVolume

__all__ = ['StagingVolumes']


class StagingVolumes:
    @staticmethod
    def of(config: dict, source: str) -> tuple[list[CopiedVolume], list[str]]:
        """Those copied from the project `source`, and the keys of those shared by name (external, or named alike in
        every project), which are never copied."""
        project = str(config.get('name') or '')
        copied, shared = [], []
        for key, spec in (config.get('volumes') or {}).items():
            spec = spec or {}
            target = str(spec.get('name') or f'{project}_{key}')
            if spec.get('external') or target != f'{project}_{key}':
                shared.append(key)
                continue
            users = tuple(
                name for name, service in (config.get('services') or {}).items()
                if any(isinstance(mount, dict) and mount.get('type') == 'volume' and mount.get('source') == key for mount in service.get('volumes') or [])
            )
            copied.append(CopiedVolume(key, f'{source}_{key}', target, users))
        return copied, shared
