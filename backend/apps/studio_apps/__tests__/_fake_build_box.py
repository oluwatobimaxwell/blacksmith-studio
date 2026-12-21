"""`FakeBuildBox` — what a build box would leave in the bucket, for publishing's tests."""

from __future__ import annotations

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage

from apps.studio_apps.__tests__._bundles import bundle_zip, manifest
from apps.studio_apps.exceptions import AppBuildFailed
from apps.studio_apps.publishing.app_build_box import BUNDLE_ZIP, SOURCE_ZIP


class FakeBuildBox:
    """What a build box would leave in the bucket: the save with the version written in, and its bundle."""

    def __init__(
        self, bucket, *, fails: str = '', bundled_version: str = '', bundled_id: str = '', on_bundle=None
    ) -> None:
        self._bucket, self._fails, self._on_bundle = bucket, fails, on_bundle
        self._bundled_version, self._bundled_id = bundled_version, bundled_id
        self.version = ''

    def __call__(self, project):
        self.project = project
        return self

    def __enter__(self):
        return self

    def __exit__(self, *_):
        return None

    def unpack(self, url: str, save: str) -> None:
        self.unpacked = save

    def set_version(self, version: str) -> None:
        self.version = version

    def pack_source(self, *, author: str, email: str) -> tuple[str, int]:
        return 'c0ffee', len(self._source())

    def bundle(self) -> int:
        if self._on_bundle:
            self._on_bundle()
        if self._fails:
            raise AppBuildFailed(self._fails)
        return len(self._bundle())

    def put(self, path: str, url: str) -> None:
        key = url.removeprefix('https://bucket.test/').removesuffix('?signed')
        data = {SOURCE_ZIP: self._source, BUNDLE_ZIP: self._bundle}[path]()
        default_storage.save(key, ContentFile(data))
        self._bucket.arrive(key, size=len(data), content_type='application/zip')
        self._bucket.bodies[key] = data

    def _source(self) -> bytes:
        return bundle_zip(manifest(version=self.version))

    def _bundle(self) -> bytes:
        over = {'version': self._bundled_version or self.version}
        return bundle_zip(manifest(**over, **({'id': self._bundled_id} if self._bundled_id else {})))
