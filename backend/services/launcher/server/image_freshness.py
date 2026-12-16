"""`ImageFreshness` — whether a container runs an older image than its role's current one.

A box is kept between runs, so without this it runs the image it started on for as long as it lives, whatever was
deployed since. The current image is its role's, named by the label it was started with; a container from before that
label is matched by its image's repository, so a deploy's new tag still counts as newer.
"""
from __future__ import annotations

from typing import Any

from services.launcher.server.config import config

__all__ = ['ImageFreshness']


class ImageFreshness:
    def __init__(self, client: Any) -> None:
        self._client = client
        #: The current image's id by reference, read once a listing.
        self._ids: dict[str, str | None] = {}

    def is_outdated(self, container: Any) -> bool:
        current = self._current_reference(container)
        if not current:
            return False
        running = (container.attrs or {}).get('Image', '')
        # A current image this node has not pulled is newer than anything running here.
        return self._id_of(current) != running

    @staticmethod
    def _current_reference(container: Any) -> str:
        role = (container.labels or {}).get(config.ROLE_LABEL, '')
        if role:
            return config.image_for(role)
        started_from = ((container.attrs or {}).get('Config') or {}).get('Image', '')
        return config.image_of_repository(started_from)

    def _id_of(self, reference: str) -> str | None:
        if reference not in self._ids:
            try:
                self._ids[reference] = self._client.images.get(reference).id
            except Exception:
                self._ids[reference] = None
        return self._ids[reference]
