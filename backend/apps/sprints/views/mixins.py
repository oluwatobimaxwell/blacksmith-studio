"""Shared view behaviour for the sprint app's HTTP surface."""

from __future__ import annotations

from django.db.models import QuerySet
from rest_framework.response import Response

from apps.sprints.serializers import TaskActivityEventSerializer


class ActivityFeedMixin:
    """Renders a `SprintEvent` queryset as a paginated audit feed.

    Two viewsets expose one: `TaskViewSet.activity` scoped to a task,
    `SprintViewSet.activity` scoped to a whole sprint. They serialise
    the same rows with the same serializer, so the hydration belongs
    here rather than being restated at each call site — when
    `TaskActivityEventSerializer` gained `task_code`, only the caller
    that happened to be under edit got the matching `select_related`,
    and the other quietly started an N+1. Putting the joins next to the
    serializer that needs them makes that failure impossible to repeat.
    """

    def activity_response(self, events: QuerySet) -> Response:
        events = events.select_related('actor_user', 'task').order_by(
            '-created_at',
        )
        page = self.paginate_queryset(events)
        if page is not None:
            return self.get_paginated_response(
                TaskActivityEventSerializer(page, many=True).data,
            )
        return Response(TaskActivityEventSerializer(events, many=True).data)
