"""`AppHosting` — whether this server can run outside apps, and where their screens are."""

from __future__ import annotations

from typing import TYPE_CHECKING

from urllib.parse import urlsplit

from django.conf import settings

from utils.instance import InstanceValues

from apps.uploads.services.bucket import Bucket

if TYPE_CHECKING:
    from apps.studio_apps.manifests import AppPlace
    from apps.studio_apps.models import App, AppVersion

__all__ = ['AppHosting']


class AppHosting:
    """Each outside app gets its own origin on the apps domain, `<origin label>.<apps domain>`, so apps never share
    storage with Studio or with each other."""

    @staticmethod
    def domain() -> str:
        return settings.APPS_DOMAIN

    @classmethod
    def refusal(cls) -> str:
        """Why outside apps cannot run on this server, or ''."""
        if not cls.domain():
            return 'This server has no apps domain set, so it runs only the apps built into Studio.'
        if cls._same_site_as_studio(cls.domain()):
            return (
                "The apps domain must be a site of its own, not Studio's or one under it, so apps cannot reach "
                "Studio's sign-in. Set the apps domain to a separate domain."
            )
        if not Bucket.configured():
            return 'This server has no file storage set up, so it cannot keep apps.'
        return ''

    @staticmethod
    def _same_site_as_studio(domain: str) -> bool:
        """Whether the apps domain shares a site with Studio. Without the Public Suffix List, a site is its last two
        labels, as browsers take an unknown suffix: this may refuse two sites under one shared suffix, never pass one."""
        studio = (urlsplit(InstanceValues.address('TEAM_APP_URL')).hostname or '').lower()
        apps = domain.split(':')[0]
        return bool(studio) and apps.split('.')[-2:] == studio.split('.')[-2:]

    @classmethod
    def label_of(cls, host: str) -> str:
        """The app's origin label when `host` is an app's own origin, else ''."""
        domain = cls.domain()
        if not domain:
            return ''
        label, dot, rest = host.lower().partition('.')
        return label if dot and rest == domain and label.isalnum() else ''

    @classmethod
    def origin_of(cls, app: App) -> str:
        """The app's own origin, where its screens are served."""
        hostname = cls.domain().split(':')[0]
        scheme = 'http' if hostname == 'localhost' or hostname.endswith('.localhost') else 'https'
        return f'{scheme}://{app.origin_label}.{cls.domain()}'

    @classmethod
    def screen_url(cls, version: AppVersion, path: str) -> str:
        """Where one of a version's `ui/` files is served."""
        return f'{cls.origin_of(version.app)}/{version.version}/{path.removeprefix("ui/")}'

    @classmethod
    def place_url(cls, version: AppVersion, place: AppPlace) -> str:
        """Where a tab or card opens: its page, on its route, which the app's router reads from the fragment."""
        url = cls.screen_url(version, place.ui)
        return f'{url}#{place.route}' if place.route else url
