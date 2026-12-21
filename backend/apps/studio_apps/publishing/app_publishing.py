"""`AppPublishing` — Publish pressed on an app built in Studio: its latest save built in a build box and installed as
a new version, through the same checks as an upload, as the admin who pressed it (docs/app-builder.md)."""

from __future__ import annotations

import logging
from typing import Any

from django.db import IntegrityError, transaction
from django.utils import timezone

from apps.sprints.services.task_work.step_context import StepContext
from apps.studio_apps.exceptions import AppBuildFailed, AppRefused, AppSourceMoved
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


class AppPublishing:
    @staticmethod
    def may_publish(user: Any, app: App) -> bool:
        """Whoever may change the app's code: its workspace's owners and admins."""
        return AppSourceAccess.refusal(user, app) is None

    def plan(self, *, user: Any, app: App) -> dict[str, Any]:
        """The versions to show beside Publish, whether the person may press it, and how the last publish went."""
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
        """A publish of `version` begun, its build left to a worker. Refused with nothing saved, a version that is not
        new, or one building already."""
        from apps.studio_apps.tasks import publish_app

        refusal = AppSourceAccess.refusal(user, app)
        if refusal:
            raise AppRefused(refusal)
        if AppSourceHistory.latest(app) is None:
            raise AppRefused(NOTHING_SAVED)
        AppPublishVersion(saved='', published=AppPublishVersion.published_of(app)).check(version)
        try:
            with transaction.atomic():
                publish = AppPublish.objects.create(app=app, version=version, by=user)
        except IntegrityError as exc:
            raise AppRefused(BUSY) from exc
        AppPublishNews().changed(publish)
        transaction.on_commit(lambda: publish_app.delay(publish_id=str(publish.pk)))
        return publish

    def run(self, publish: AppPublish) -> None:
        """The build and the install, ending the publish as published, refused with why, or failed. Never raises."""
        try:
            self._built(publish)
        except AppSourceMoved:
            self._end(publish, AppPublishState.REFUSED, MOVED)
        except (AppRefused, UploadRefused) as exc:
            self._end(publish, AppPublishState.REFUSED, exc.said)
        except AppBuildFailed as exc:
            self._end(publish, AppPublishState.FAILED, exc.said)
        except Exception:
            logger.exception('app publish: %s stopped', publish.pk)
            self._end(publish, AppPublishState.FAILED, STOPPED)
        else:
            self._end(publish, AppPublishState.PUBLISHED, '')

    def _built(self, publish: AppPublish) -> None:
        app, user = publish.app, publish.by
        history = AppSourceHistory()
        source = history.latest(app)
        if source is None:
            raise AppRefused(NOTHING_SAVED)
        project = app.made_in or app.publisher.projects.first()
        if project is None:
            raise AppBuildFailed('This workspace has no project to build the app in.')
        with AppBuildBox(project) as box:
            box.unpack(history.read_url(source), str(source.pk))
            box.set_version(publish.version)
            author, email = StepContext.identity_of(user, fallback=user.get_username())
            packed = box.pack_source(author=author, email=email)
            if packed is not None:
                commit, size = packed
                granted = self._grant(user, UploadPurpose.APP_SOURCE, str(app.pk), f'{app.key}.zip', size)
                box.put(SOURCE_ZIP, granted.put_url)
                source = history.save(
                    user=user, app=app, upload_id=str(granted.upload.pk), commit=commit, based_on=str(source.pk)
                )
            bundled = self._grant(
                user, UploadPurpose.APP_BUNDLE, str(app.publisher_id), f'{app.key}-{publish.version}.zip', box.bundle()
            )
            box.put(BUNDLE_ZIP, bundled.put_url)
        BundlePublisher().publish(
            user=user,
            organization=app.publisher,
            upload_id=str(bundled.upload.pk),
            optional=None,
            source=source,
        )

    @staticmethod
    def _grant(user: Any, purpose: str, owner_id: str, name: str, size: int):
        return UploadGrants().grant(
            user=user, purpose=purpose, owner_id=owner_id, name=name, content_type='application/zip', size=size
        )

    def _end(self, publish: AppPublish, state: str, message: str) -> None:
        publish.state, publish.message, publish.ended_at = state, message[:500], timezone.now()
        publish.save(update_fields=['state', 'message', 'ended_at', 'updated_at'])
        AppPublishNews().changed(publish)
