"""`AppPublishing` — Publish pressed on an app built in Studio: its latest save built in a build box and installed as
a new version, through the same checks as an upload, as the admin who pressed it (docs/app-builder.md)."""

from __future__ import annotations

import logging
from datetime import datetime, timedelta
from typing import Any

from django.db import IntegrityError, transaction
from django.db.models import Q
from django.utils import timezone

from apps.sprints.services.task_work.step_context import StepContext
from apps.studio_apps.exceptions import AppBuildFailed, AppPublishReplaced, AppRefused, AppSourceMoved
from apps.studio_apps.models import App, AppPublish, AppPublishState
from apps.studio_apps.publishing.app_build_box import BUNDLE_ZIP, SOURCE_ZIP, AppBuildBox
from apps.studio_apps.publishing.app_publish_news import AppPublishNews
from apps.studio_apps.publishing.app_publish_version import AppPublishVersion
from apps.studio_apps.services.bundle_publisher import BundlePublisher
from apps.studio_apps.sources.app_source_access import AppSourceAccess
from apps.studio_apps.sources.app_source_history import AppSourceHistory
from apps.uploads.enums import UploadPurpose
from apps.uploads.exceptions import UploadRefused
from apps.uploads.services.upload_grants import UploadGrants

__all__ = ['AppPublishing']

logger = logging.getLogger(__name__)

NOTHING_SAVED = 'Nothing of this app is saved yet. Build it in a chat first.'
BUSY = 'This app is being published already.'
MOVED = 'A newer save came in while it was building. Publish again to publish that one.'
STOPPED = 'Publishing stopped before it finished. Publish again to retry.'
#: Waiting this long for a worker, a publish is given up: one that turns up after finds it ended and stops.
QUEUED_FOR = timedelta(minutes=20)
#: Past the build task's own time limit, from when its worker took it up: a worker still on it by then is gone.
LEASED_FOR = timedelta(minutes=20)
#: How long past either a publish is looked at again, so the check never comes before it.
CHECK_BACK_SLACK = timedelta(minutes=1)


class AppPublishing:
    @staticmethod
    def may_publish(user: Any, app: App) -> bool:
        """Whoever may change the app's code: its workspace's owners and admins."""
        return AppSourceAccess.refusal(user, app) is None

    def plan(self, *, user: Any, app: App) -> dict[str, Any]:
        """The versions to show beside Publish, whether the person may press it, and how the last publish went: one its
        worker abandoned shows as ended, so Publish can be pressed again."""
        self.end_abandoned(app)
        source = AppSourceHistory.latest(app)
        version = AppPublishVersion.of(app, source)
        return {
            'saved': version.saved,
            'published': version.published,
            'suggested': version.suggested,
            'can_publish': self.may_publish(user, app) and source is not None,
            'latest': app.publishes.select_related('by').first(),
        }

    def start(self, *, user: Any, app: App, version: str) -> AppPublish:
        """A publish of `version` of the app's latest save as it is now, its build left to a worker. Refused with
        nothing saved, a version that is not new, or one building already; one its worker abandoned is ended first."""
        refusal = AppSourceAccess.refusal(user, app)
        if refusal:
            raise AppRefused(refusal)
        source = AppSourceHistory.latest(app)
        if source is None:
            raise AppRefused(NOTHING_SAVED)
        AppPublishVersion(saved='', published=AppPublishVersion.published_of(app)).check(version)
        self.end_abandoned(app)
        try:
            with transaction.atomic():
                publish = AppPublish.objects.create(app=app, version=version, by=user, source=source)
        except IntegrityError as exc:
            raise AppRefused(BUSY) from exc
        AppPublishNews().changed(publish)
        transaction.on_commit(lambda: self._dispatch(publish))
        return publish

    def run(self, publish: AppPublish) -> None:
        """The build and the install, ending the publish as published, refused with why, or failed. Never raises. A
        worker takes the attempt up first, and does nothing with one ended meanwhile."""
        if not self._claimed(publish):
            return
        try:
            self._built(publish)
        except AppPublishReplaced:
            logger.info('app publish: %s ended before its worker finished', publish.pk)
        except AppSourceMoved:
            self._end(publish, AppPublishState.REFUSED, MOVED)
        except (AppRefused, UploadRefused) as exc:
            self._end(publish, AppPublishState.REFUSED, exc.said)
        except AppBuildFailed as exc:
            self._end(publish, AppPublishState.FAILED, exc.said)
        except Exception:
            logger.exception('app publish: %s stopped', publish.pk)
            self._end(publish, AppPublishState.FAILED, STOPPED)

    def _built(self, publish: AppPublish) -> None:
        """The save Publish was pressed on built and installed. A new save, of its version written into manifest.json,
        is kept only once the install took, in one transaction with it: a build or install that fails leaves the app's
        saves as they were."""
        app, user, source = publish.app, publish.by, publish.source
        history = AppSourceHistory()
        if source is None:
            raise AppRefused(NOTHING_SAVED)
        AppSourceHistory.check_newest(app, str(source.pk))
        project = app.made_in or app.publisher.projects.first()
        if project is None:
            raise AppBuildFailed('This workspace has no project to build the app in.')
        with AppBuildBox(project) as box:
            box.unpack(history.read_url(source), str(source.pk))
            box.set_version(publish.version)
            author, email = StepContext.identity_of(user, fallback=user.get_username())
            packed = box.pack_source(author=author, email=email)
            staged = None
            if packed is not None:
                commit, size = packed
                staged = self._grant(user, UploadPurpose.APP_SOURCE, str(app.pk), f'{app.key}.zip', size)
                box.put(SOURCE_ZIP, staged.put_url)
            bundled = self._grant(
                user, UploadPurpose.APP_BUNDLE, str(app.publisher_id), f'{app.key}-{publish.version}.zip', box.bundle()
            )
            box.put(BUNDLE_ZIP, bundled.put_url)
        with transaction.atomic():
            # Held to the end, so an attempt given up meanwhile never installs, and none is given up while it does.
            if (
                not AppPublish.objects.select_for_update()
                .filter(pk=publish.pk, state=AppPublishState.BUILDING)
                .exists()
            ):
                raise AppPublishReplaced()
            installation = BundlePublisher().publish(
                user=user,
                organization=app.publisher,
                upload_id=str(bundled.upload.pk),
                optional=None,
                built_for=(app, publish.version),
            )
            if staged is None:
                AppSourceHistory.check_newest(app, str(source.pk))
            else:
                source = history.save(
                    user=user, app=app, upload_id=str(staged.upload.pk), commit=commit, based_on=str(source.pk)
                )
            installation.version.source = source
            installation.version.save(update_fields=['source', 'updated_at'])
            self._end(publish, AppPublishState.PUBLISHED, '')

    def _claimed(self, publish: AppPublish) -> bool:
        """The attempt taken up by this worker, its lease starting now; False when it ended while queued."""
        now = timezone.now()
        taken = AppPublish.objects.filter(pk=publish.pk, state=AppPublishState.BUILDING, started_at__isnull=True)
        if not taken.update(started_at=now, updated_at=now):
            return False
        publish.started_at = now
        self._check_back(publish, after=LEASED_FOR)
        return True

    def _dispatch(self, publish: AppPublish) -> None:
        """The build handed to a worker; when the queue can't take it, the publish ends, so Publish works again."""
        from apps.studio_apps.tasks import publish_app

        try:
            publish_app.delay(publish_id=str(publish.pk))
        except Exception:
            logger.exception('app publish: %s could not be queued', publish.pk)
            self._end(publish, AppPublishState.FAILED, STOPPED)
            return
        self._check_back(publish, after=QUEUED_FOR)

    @staticmethod
    def _check_back(publish: AppPublish, *, after: timedelta) -> None:
        """Its app looked at again once `after` has passed, so a publish left building ends, and its news reaches any
        dialog open on it, though no one reads the plan again."""
        from apps.studio_apps.tasks import end_abandoned_publishes

        try:
            end_abandoned_publishes.apply_async(
                kwargs={'app_id': str(publish.app_id)}, countdown=(after + CHECK_BACK_SLACK).total_seconds()
            )
        except Exception:
            # The next read of the plan or Publish still ends it.
            logger.warning('app publish: no check back on %s could be queued', publish.pk, exc_info=True)

    def end_abandoned(self, app: App) -> None:
        """A publish of `app` that waited too long for a worker, or whose worker's lease ran out, ended."""
        for publish in app.publishes.filter(self._abandoned(timezone.now()), state=AppPublishState.BUILDING):
            logger.warning('app publish: %s was abandoned by its worker', publish.pk)
            # Rechecked as it ends: a worker that took it up meanwhile keeps it.
            self._end(publish, AppPublishState.FAILED, STOPPED, still=self._abandoned(timezone.now()))

    @staticmethod
    def _abandoned(now: datetime) -> Q:
        """Waited past `QUEUED_FOR` for a worker, or leased past `LEASED_FOR`."""
        return Q(started_at__isnull=True, created_at__lt=now - QUEUED_FOR) | Q(started_at__lt=now - LEASED_FOR)

    @staticmethod
    def _grant(user: Any, purpose: str, owner_id: str, name: str, size: int):
        return UploadGrants().grant(
            user=user, purpose=purpose, owner_id=owner_id, name=name, content_type='application/zip', size=size
        )

    def _end(self, publish: AppPublish, state: str, message: str, *, still: Q | None = None) -> None:
        """Ended once: a publish already ended, as when its worker was given up on, keeps how it ended. With `still`,
        only while the row still matches it."""
        now = timezone.now()
        building = AppPublish.objects.filter(pk=publish.pk, state=AppPublishState.BUILDING)
        ended = (building.filter(still) if still is not None else building).update(
            state=state, message=message[:500], ended_at=now, updated_at=now
        )
        publish.refresh_from_db(fields=['state', 'message', 'ended_at'])
        if ended:
            # Once it holds: whoever reads the plan again then reads it as ended.
            transaction.on_commit(lambda: AppPublishNews().changed(publish))
