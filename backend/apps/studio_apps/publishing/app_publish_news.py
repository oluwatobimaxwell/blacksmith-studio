"""`AppPublishNews` — telling the workspace that publishing one of its apps moved on."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus
from apps.studio_apps.models import AppPublish

__all__ = ['AppPublishNews']


class AppPublishNews:
    """On the workspace's channel, as the Apps page and an app's page are the workspace's: they read it again, and
    whoever pressed Publish is told how it went."""

    def changed(self, publish: AppPublish) -> None:
        RealtimeBus.app_publish.publish(
            publish.app.publisher_id,
            'changed',
            app=str(publish.app_id),
            name=publish.app.name,
            version=publish.version,
            state=publish.state,
            message=publish.message,
            by=publish.by_id,
        )
