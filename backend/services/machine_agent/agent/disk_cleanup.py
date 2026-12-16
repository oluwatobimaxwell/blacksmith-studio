"""`DiskCleanup` — freeing the room a person chose on the server: unused images, build cache, stopped containers,
and the unused volumes they named."""

from __future__ import annotations

import logging
from typing import Any

from services.machine_agent.agent.disk_survey import DiskSurvey

__all__ = ['DiskCleanup']

logger = logging.getLogger('agent')


class DiskCleanup:
    """Only what was asked for. Stopped containers go first, then images no container uses, then build cache; each
    volume named is removed only if it is still unused and not the agent's own when the cleanup reaches it, so a
    volume a deploy took up since the survey is left where it is. Says how much each freed, what could not go, and the
    disk as it is left, so nothing has to ask for it again."""

    def __init__(self, docker: Any, survey: DiskSurvey | None = None) -> None:
        self._docker = docker
        self._survey = survey or DiskSurvey(docker)

    def clean(self, *, containers: bool = False, images: bool = False, build_cache: bool = False, volumes: list[str] | None = None) -> dict:
        freed: dict[str, int] = {}
        failed: list[dict] = []
        if containers:
            freed['containers'] = self._reclaimed(self._docker.containers.prune())
        if images:
            freed['images'] = self._reclaimed(self._docker.images.prune(filters={'dangling': False}))
        if build_cache:
            freed['build_cache'] = self._reclaimed(self._docker.api.prune_builds())
        removed: list[str] = []
        if volumes:
            # Read now, just before removing: a volume a deploy took up since the survey is no longer listed.
            unused = self._survey.unused_volume_sizes(self._docker.api.df())
            freed['volumes'] = 0
            for name in volumes:
                if name not in unused:
                    failed.append({'name': name, 'reason': 'It is in use now, so it was kept.'})
                    continue
                try:
                    self._docker.volumes.get(name).remove()
                except Exception as exc:
                    logger.warning('Could not remove the volume %s: %s', name, exc)
                    failed.append({'name': name, 'reason': 'Docker would not remove it.'})
                    continue
                removed.append(name)
                freed['volumes'] += unused[name]
        return {
            'freed': freed, 'freed_bytes': sum(freed.values()), 'removed_volumes': removed, 'failed': failed,
            'survey': self._survey.survey(),
        }

    @staticmethod
    def _reclaimed(result: Any) -> int:
        return int((result or {}).get('SpaceReclaimed') or 0)
