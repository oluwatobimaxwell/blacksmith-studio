from __future__ import annotations

import django_filters

from apps.ai.models import Message, MessageRole


class MessageFilter(django_filters.FilterSet):
    role = django_filters.ChoiceFilter(choices=MessageRole.choices)
    sender_agent_slug = django_filters.CharFilter(
        field_name='produced_by_run__agent_slug',
    )
    since = django_filters.IsoDateTimeFilter(
        field_name='created_at', lookup_expr='gte',
    )
    until = django_filters.IsoDateTimeFilter(
        field_name='created_at', lookup_expr='lte',
    )

    class Meta:
        model = Message
        fields = ['role', 'sender_agent_slug', 'since', 'until']
