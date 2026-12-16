"""`UsageEvents`: a run's model call was counted, so its chat's usage reads again."""

from __future__ import annotations

from typing import Any

from apps.realtime_v2.bus import RealtimeBus

from apps.sprints.models import TaskRun
from apps.sprints.utils.subject_ids import live_ids, project_id_of

__all__ = ['UsageEvents']


class UsageEvents:
    @staticmethod
    def counted(run_id: Any) -> None:
        run = TaskRun.objects.select_related('task__sprint', 'session').filter(pk=run_id).first()
        if run is not None:
            RealtimeBus.run_usage.publish(project_id_of(run), 'counted', **live_ids(run))
