"""`AppSourceHistory` — an app's saved archives: a save, a restore, the newest, a download link, and the trimming to
the last few."""

from __future__ import annotations

import logging
from typing import Any

from django.db import transaction

from apps.studio_apps.exceptions import AppRefused, AppSourceMoved
from apps.studio_apps.models import App, AppSource
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.services.bucket import Bucket
from apps.uploads.services.upload_attach import UploadAttach

__all__ = ['AppSourceHistory']

logger = logging.getLogger(__name__)

#: How many of the newest saves are kept, besides those a published version keeps for good.
KEPT = 20
#: A save's `based_on` when any newest save will do.
ANY = object()


class AppSourceHistory:
    """Saves go through the uploads grant (`app_source`, owned by the app), whose owner check is `AppSourceAccess`."""

    def __init__(self, bucket: Bucket | None = None) -> None:
        self._bucket = bucket or Bucket()

    @staticmethod
    def latest(app: App) -> AppSource | None:
        return app.sources.first()

    def save(self, *, user: Any, app: App, upload_id: str, commit: str = '', based_on: Any = ANY) -> AppSource:
        """The archive granted and put, checked and recorded as the app's newest source. Its upload, only the grant,
        goes once its archive is the app's. With `based_on`, the id of the save it was made over or None for none, it
        is refused with `AppSourceMoved` unless that is still the newest: its upload is then left to be swept away."""
        with transaction.atomic():
            App.objects.select_for_update().filter(pk=app.pk).first()
            if based_on is not ANY:
                self.check_newest(app, based_on)
            try:
                [upload] = UploadAttach(bucket=self._bucket).take(
                    user=user, purpose=UploadPurpose.APP_SOURCE, owner_id=str(app.pk), upload_ids=[upload_id]
                )
            except UploadRefused as exc:
                raise AppRefused(exc.said) from exc
            saved = AppSource.objects.create(app=app, key=upload.key, size=upload.size, saved_by=user, commit=commit)
            upload.delete()
        # Once committed: within a caller's transaction that rolls back, an archive removed would leave its save
        # with nothing to download.
        transaction.on_commit(lambda: self._trim(app))
        self._keep_icon(saved)
        return saved

    @classmethod
    def check_newest(cls, app: App, source_id: str | None) -> None:
        """Refused with `AppSourceMoved` unless the save `source_id`, or None for none, is still the app's newest."""
        latest = cls.latest(app)
        if (str(latest.pk) if latest is not None else None) != source_id:
            raise AppSourceMoved(latest)

    def restore(self, *, user: Any, source: AppSource) -> AppSource:
        """`source`'s archive saved again as the newest, sharing its key. A chat on the app brings it in as its next
        turn starts."""
        with transaction.atomic():
            App.objects.select_for_update().filter(pk=source.app_id).first()
            restored = AppSource.objects.create(
                app=source.app,
                key=source.key,
                size=source.size,
                saved_by=user,
                restored_from=source,
                commit=source.commit,
            )
        self._trim(source.app)
        self._keep_icon(restored)
        return restored

    @staticmethod
    def _keep_icon(source: AppSource) -> None:
        """The save's icon kept by Studio once the save is committed, off the request: it reads the save's archive."""
        from apps.studio_apps.tasks import keep_app_icon

        transaction.on_commit(lambda: keep_app_icon.delay(source_id=str(source.pk)))

    def read_url(self, source: AppSource) -> str:
        """A signed link to the archive, for a chat's sandbox to unpack."""
        return self._bucket.get_url(source.key)

    def download_url(self, source: AppSource) -> str:
        """A signed link the browser saves as a zip named for the app and the save."""
        return self._bucket.get_url(source.key, download_as=f'{source.app.key}-{source.created_at:%Y%m%d-%H%M%S}.zip')

    def _trim(self, app: App) -> None:
        """Every save past the newest `KEPT` that no version keeps is removed, and with the last save using it, its
        archive."""
        old = list(app.sources.filter(versions__isnull=True).values_list('pk', 'key')[KEPT:])
        if not old:
            return
        AppSource.objects.filter(pk__in=[pk for pk, _ in old]).delete()
        keys = {key for _, key in old}
        unused = keys - set(app.sources.filter(key__in=keys).values_list('key', flat=True))
        for key in unused:
            try:
                self._bucket.delete(key)
            except Exception:
                logger.warning('studio_apps: could not remove the archive %s', key, exc_info=True)
