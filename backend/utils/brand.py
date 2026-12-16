"""Brand asset URL helpers.

Brand marks live in a project-level static dir, `static/brand/`, so any surface — emails, admin theme,
server-rendered marketing pages, future PDF generators — can
reference them without pinning a dependency on `apps/notifications`.

URLs returned here are absolute (`SITE_URL` + `/static/…`) because
the most common consumer is email HTML, which is fetched out-of-band
by mail clients and can't follow relative paths.
"""

from __future__ import annotations

from utils.instance import InstanceValues


class BrandAssets:
    """Resolves absolute URLs for project-level brand marks."""

    def site_origin(self) -> str:
        return InstanceValues.address('SITE_URL') or 'http://localhost:8000'

    def wordmark_url(self, filename: str) -> str:
        return f'{self.site_origin()}/static/brand/{filename}'

    def mark_url(self, name: str, *, animated: bool = False) -> str:
        """A studio role's mark, `'agent'` or `'reviewer'`: the face the studio shows for it. `animated` is the same
        mark moving, as a GIF whose first frame is the whole mark, for the clients that show only that."""
        filename = f'{name}-mark-animated.gif' if animated else f'{name}-mark.png'
        return f'{self.site_origin()}/static/brand/{filename}'
