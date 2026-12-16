from __future__ import annotations

import django_filters

from apps.ai.models import CanvasAttachment


class CanvasAttachmentFilter(django_filters.FilterSet):
    """Views filed against one sprint or one task.

    Both are exact-id filters and one of them is always supplied — the
    surfaces ask "what is attached to this sprint", never "everything
    attached to anything".
    """

    sprint_id = django_filters.UUIDFilter(field_name='sprint_id')
    task_id = django_filters.UUIDFilter(field_name='task_id')

    class Meta:
        model = CanvasAttachment
        fields = ['sprint_id', 'task_id']
