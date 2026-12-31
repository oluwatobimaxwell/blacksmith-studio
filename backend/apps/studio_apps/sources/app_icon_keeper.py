"""`AppIconKeeper` — an app's icon kept by Studio as a file of its own, from the app's latest save, so it can be shown
while no machine runs the app: on its tabs, in Studio's menu and on its page, as a dev install's other files cannot."""

from __future__ import annotations

import hashlib
import io
import json
import logging
import zipfile
from pathlib import PurePosixPath

from apps.studio_apps.manifests.profile_reader import ProfileReader
from apps.studio_apps.models import App, AppSource
from apps.studio_apps.services.app_hosting import AppHosting
from apps.studio_apps.services.app_screen_headers import AppScreenHeaders
from apps.uploads.services.bucket import Bucket

__all__ = ['AppIconKeeper']

logger = logging.getLogger(__name__)


class AppIconKeeper:
    """The icon is the image the save's `manifest.json` names as its `logo`, kept under a key named by its sha256, so
    its address changes only when it does and can be cached for good. The app and its dev installs record it; the one
    before is removed once replaced."""

    #: The images an icon may be, by their extension: those a manifest's logo may name, but a picture, never a script.
    IMAGES: frozenset[str] = frozenset(ProfileReader.IMAGES) - {'.svg'}
    #: The largest icon kept, in bytes: as large as Studio lets one be uploaded.
    LARGEST = 256 * 1024
    #: The address an icon is served at on the app's own origin, after this.
    PREFIX = '_icon'

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    def keep(self, source: AppSource) -> str:
        """The icon of `source`, which should be its app's latest save, kept and recorded on the app and its dev
        installs; its key, or '' for a save with none. Never raises: an icon not kept leaves the one before."""
        app = source.app
        try:
            icon = self._icon_of(source)
            key = self._key_of(app, *icon) if icon else ''
            if icon and key != app.logo_key:
                self._bucket.put_bytes(key, icon[0], content_type=AppScreenHeaders.content_type(key))
        except Exception:
            logger.warning('app icons: could not keep the icon of %s', app.key, exc_info=True)
            return app.logo_key
        if key != app.logo_key:
            before, app.logo_key = app.logo_key, key
            App.objects.filter(pk=app.pk).update(logo_key=key)
            app.dev_installs().update(logo_key=key)
            self._drop(before)
        return key

    @classmethod
    def url_of(cls, app: App) -> str:
        """Where the icon Studio keeps for `app` is served: on its own origin, as its screens are, under the icon's
        name, which changes only when the icon does; '' for none."""
        if not app.logo_key:
            return ''
        return f'{AppHosting.origin_of(app)}/{cls.PREFIX}/{cls.name_of(app.logo_key)}'

    @staticmethod
    def name_of(key: str) -> str:
        """The icon's name in its address: the last part of its key."""
        return PurePosixPath(key).name

    def read(self, key: str) -> bytes:
        return self._bucket.read_bytes(key)

    def _icon_of(self, source: AppSource) -> tuple[bytes, str] | None:
        """The icon's bytes and extension, read from the save's archive alone, or None when the save names none, or one
        that is not an image Studio keeps."""
        with zipfile.ZipFile(io.BytesIO(self._bucket.read_bytes(source.key))) as zipped:
            try:
                manifest = json.loads(zipped.read('manifest.json'))
            except (KeyError, ValueError):
                return None
            logo = manifest.get('logo') if isinstance(manifest, dict) else None
            if not isinstance(logo, str) or not logo.startswith('ui/'):
                return None
            suffix = PurePosixPath(logo).suffix.lower()
            try:
                info = zipped.getinfo(logo)
            except KeyError:
                return None
            if suffix not in self.IMAGES or info.file_size > self.LARGEST:
                return None
            return zipped.read(info), suffix

    @staticmethod
    def _key_of(app: App, data: bytes, suffix: str) -> str:
        return f'apps/{app.pk}/icon/{hashlib.sha256(data).hexdigest()}{suffix}'

    def _drop(self, key: str) -> None:
        if not key:
            return
        try:
            self._bucket.delete(key)
        except Exception:
            logger.warning('app icons: could not remove the icon %s', key, exc_info=True)
