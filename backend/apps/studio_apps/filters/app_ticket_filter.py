"""`AppTicketFilter`: the tickets an app lists, with `status` meaning what it reads as, so a list asked for In progress
holds the Flow tickets in Build too."""

from __future__ import annotations

import django_filters

from apps.sprints.filters.task import TaskFilter
from apps.studio_apps.services.app_ticket_status import AppTicketStatus
from apps.studio_apps.utils.app_ticket_status import APP_STATUS_CHOICES

__all__ = ['AppTicketFilter']


class AppTicketFilter(TaskFilter):
    status = django_filters.ChoiceFilter(choices=APP_STATUS_CHOICES, method='filter_status')

    def filter_status(self, queryset, _name, value):
        return queryset.filter(status__in=AppTicketStatus.matching(value))
