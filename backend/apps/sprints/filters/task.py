from __future__ import annotations

import django_filters
from django.db.models import Q

from apps.sprints.models import BOARD_STATUSES, CLOSED_STATUSES, Task, TaskPriority, TaskStatus


class TaskFilter(django_filters.FilterSet):
    sprint_id = django_filters.CharFilter(field_name='sprint_id')
    project = django_filters.UUIDFilter(field_name='sprint__project_id', label="The project's tickets.")
    code = django_filters.CharFilter(field_name='code', label='The ticket by its code, such as S1-003, with `project`.')
    status = django_filters.ChoiceFilter(choices=TaskStatus.choices)
    priority = django_filters.ChoiceFilter(choices=TaskPriority.choices)
    assignee_user_id = django_filters.CharFilter(field_name='assignee_user_id')
    assignee_agent_slug = django_filters.CharFilter(field_name='assignee_agent_slug')
    search = django_filters.CharFilter(method='filter_search', label='Tickets whose code or title holds this.')
    is_open = django_filters.BooleanFilter(
        method='filter_open', label='Tickets still to be worked: not drafts, not closed.'
    )
    set_aside = django_filters.BooleanFilter(
        method='filter_set_aside',
        label='Work that was put down rather than finished.',
    )
    on_flow_board = django_filters.BooleanFilter(
        method='filter_on_flow_board',
        label='The tickets a Flow board shows: every one on a stage, and Done only lately.',
    )

    class Meta:
        model = Task
        fields = [
            'sprint_id',
            'project',
            'code',
            'status',
            'priority',
            'assignee_user_id',
            'assignee_agent_slug',
            'search',
            'is_open',
            'set_aside',
            'on_flow_board',
        ]

    @staticmethod
    def listed(queryset, params):
        """A list of tickets is the board's, `BOARD_STATUSES` and nothing else, so it and the drawer (`set_aside`)
        partition every task between them. Asking for an off-board status by name still gets it: that is how the
        kickoff review reads drafts back. Only lists: a ticket's own address reaches it wherever it is."""
        if params.get('status') or params.get('set_aside') in ('true', 'True', '1'):
            return queryset
        return queryset.filter(status__in=BOARD_STATUSES)

    def filter_search(self, queryset, name, value):
        words = value.split()
        for word in words:
            queryset = queryset.filter(Q(code__icontains=word) | Q(title__icontains=word))
        return queryset

    def filter_open(self, queryset, name, value):
        if not value:
            return queryset
        return queryset.exclude(status__in=[*CLOSED_STATUSES, TaskStatus.DRAFT])

    def filter_on_flow_board(self, queryset, name, value):
        from apps.sprints.flow.services import FlowBoard

        return queryset.filter(FlowBoard.shown()) if value else queryset

    def filter_set_aside(self, queryset, name, value):
        """`?set_aside=true` — everything the board doesn't show, which
        is the exact complement of `BOARD_STATUSES`: drafts awaiting
        acceptance, cancelled work, and anything archived.

        It used to be `cancelled OR archived_at IS NOT NULL`, which
        is narrower than "not on the board" — a draft that was never
        archived fell through both filters and appeared nowhere.
        Stating it as the complement means the two surfaces cannot
        disagree about a task again, whatever statuses get added
        later.
        """
        if not value:
            return queryset
        return queryset.exclude(status__in=BOARD_STATUSES)
