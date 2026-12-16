"""`MyTasksLive` — each member's own open tickets, sent to them as tickets move."""

from __future__ import annotations

import logging
from typing import Any

__all__ = ['MyTasksLive']

logger = logging.getLogger(__name__)


class MyTasksLive:
    """Sent to every member of the project, not only the assignees now: a
    ticket handed from one person to another leaves the first one's list,
    and they have to be told. Carries the count and the first page, what
    `GET /tasks/mine/` answers first. Never raises: the rows are the
    record."""

    def publish(self, project_id: Any) -> None:
        from django.conf import settings

        from apps.projects.models import ProjectMembership
        from apps.realtime_v2 import RealtimeBus

        from apps.sprints.serializers import TaskLiveSerializer
        from apps.sprints.services.tasks.my_tasks import MyTasks

        try:
            member_ids = ProjectMembership.objects.active().filter(
                project_id=project_id,
            ).values_list('user_id', flat=True)
            for user_id in member_ids:
                tasks = MyTasks().open_now(user_id, project_id)
                first_page = tasks[:settings.REST_FRAMEWORK['PAGE_SIZE']]
                RealtimeBus.task_live.publish_to_user(
                    user_id, 'mine',
                    project_id=str(project_id),
                    count=tasks.count(),
                    tasks=TaskLiveSerializer(first_page, many=True).data,
                )
        except Exception:
            logger.warning('flow: could not send my tasks for project %s', project_id, exc_info=True)
