"""`AppIdSuggester` — the manifest id Studio suggests for a new app of a workspace: its handle and the app's name, as
lowercase words with dashes, the way the "Build an app" form suggests it; and which ids apps have already."""

from __future__ import annotations

from collections.abc import Iterable

from django.utils.text import slugify

from apps.organizations.models import Organization
from apps.studio_apps.manifests.manifest_reader import ManifestReader
from apps.studio_apps.models import App

__all__ = ['AppIdSuggester']


class AppIdSuggester:
    def __init__(self, workspace: Organization) -> None:
        self._workspace = workspace

    def suggested(self, name: str) -> str:
        """`<workspace>.<name>`, or '' for a name with no letters or digits."""
        app = self._part(name, ManifestReader.ID_APP_LONGEST)
        return f'{self._part(self._workspace.slug, ManifestReader.ID_WORKSPACE_LONGEST)}.{app}' if app else ''

    @staticmethod
    def taken(keys: Iterable[str]) -> set[str]:
        """Those of `keys` an app has already."""
        return set(App.objects.filter(key__in=list(keys)).values_list('key', flat=True))

    @staticmethod
    def _part(text: str, longest: int) -> str:
        return slugify(text)[:longest].strip('-')
