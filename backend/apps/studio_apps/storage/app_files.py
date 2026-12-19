"""`AppFiles` — the files an installation's backend keeps in the bucket."""

from __future__ import annotations

from django.db import transaction

from apps.studio_apps.exceptions import AppRefused
from apps.studio_apps.models import AppFile, AppFileState, AppInstallation
from apps.studio_apps.storage.app_data_limits import AppDataLimits
from apps.uploads.services.bucket import Bucket, media_type

__all__ = ['AppFiles']


class AppFiles:
    """A file is granted first: Studio names its key and signs a link the backend puts exactly that type and size to.
    It counts once Studio has found it in the bucket as granted. Granted ones never found are swept after a day."""

    def __init__(self, installation: AppInstallation, bucket: Bucket | None = None) -> None:
        self._installation = installation
        self._bucket = bucket or Bucket()

    def all(self):
        """Its files, granted or stored."""
        return AppFile.objects.filter(installation=self._installation)

    def stored(self):
        return self.all().filter(state=AppFileState.STORED)

    @transaction.atomic
    def grant(self, *, name: str, content_type: str, size: int) -> tuple[AppFile, str]:
        """The new file and the link to put it to."""
        if not Bucket.configured():
            raise AppRefused('This Studio keeps no files for apps: it has no bucket.')
        AppDataLimits.make_room(
            self._installation,
            self.all(),
            size,
            AppDataLimits.file_bytes(),
            full="This app's files are full: delete some first.",
        )
        kind = media_type(content_type)
        made = AppFile.objects.create(installation=self._installation, name=name, content_type=kind, size=size)
        return made, self._bucket.put_url(made.key, content_type=kind, size=size)

    def confirm(self, file: AppFile) -> AppFile:
        """Counts it as stored once the bucket holds what was granted."""
        if file.state == AppFileState.STORED:
            return file
        found = self._bucket.head(file.key)
        if found is None or (found.size, found.content_type) != (file.size, file.content_type):
            raise AppRefused('The file is not in the bucket as it was granted: put it to the link first.')
        file.state = AppFileState.STORED
        file.save(update_fields=['state', 'updated_at'])
        return file

    def url(self, file: AppFile) -> str:
        """A link to read it for a while."""
        return self._bucket.get_url(file.key)

    def delete(self, file: AppFile) -> None:
        self._bucket.delete(file.key)
        file.delete()
