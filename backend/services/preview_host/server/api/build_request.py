"""A build the backend asked for, checked before any of it reaches the daemon."""
from __future__ import annotations

from services.preview_host.server.builds import BuildJob
from services.preview_host.server.daemon import Resources
from services.preview_host.server.errors import HostError
from services.preview_host.server.naming import Names

__all__ = ['BuildRequest']


class BuildRequest:
    @staticmethod
    def parse(ref: str, body: dict) -> BuildJob:
        release = str(body.get('release') or '')
        targets = body.get('targets') or []
        files = body.get('files') or {}
        build_args = body.get('build_args') or {}
        target_labels = body.get('target_labels') or {}
        if not Names.is_safe(release):
            raise HostError('bad release', 400)
        if not targets or not all(isinstance(one, str) and Names.is_safe(one) for one in targets):
            raise HostError('bad targets', 400)
        if not all(isinstance(one, dict) for one in (files, build_args, target_labels)):
            raise HostError('bad files or build args', 400)
        return BuildJob(
            ref=ref,
            release=release,
            source_url=str(body.get('source_url') or ''),
            files={str(key): str(value) for key, value in files.items()},
            dockerfile=str(body.get('dockerfile') or 'Dockerfile'),
            targets=list(targets),
            build_args={str(key): str(value) for key, value in build_args.items()},
            target_labels={str(key): str(value) for key, value in target_labels.items()},
            memory_mb=Resources.parse(body.get('resources')).memory_mb * len(target_labels or targets),
        )
