"""`PreviewEvents`: tells a project's tabs its preview or one of its releases changed (a step, a line of the build,
live, failed, asleep, awake), so they read them again."""

from __future__ import annotations

from typing import Any

from apps.realtime_v2.bus import RealtimeBus

__all__ = ['PreviewEvents']


class PreviewEvents:
    @staticmethod
    def changed(project_id: Any) -> None:
        if project_id:
            RealtimeBus.preview.publish(project_id, 'changed')
