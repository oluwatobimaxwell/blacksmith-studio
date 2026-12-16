from __future__ import annotations

import django_filters

from apps.ai.models import Conversation, ConversationKind, ConversationStatus


class ConversationFilter(django_filters.FilterSet):
    kind = django_filters.ChoiceFilter(choices=ConversationKind.choices)
    status = django_filters.ChoiceFilter(choices=ConversationStatus.choices)
    project_id = django_filters.CharFilter(field_name='project_id')

    class Meta:
        model = Conversation
        fields = ['kind', 'status', 'project_id']
