from __future__ import annotations

import django_filters

from apps.comments.models import Comment


class CommentFilter(django_filters.FilterSet):
    ordering = django_filters.OrderingFilter(
        fields=(('created_at', 'created_at'),),
    )
    include_deleted = django_filters.BooleanFilter(
        method='filter_include_deleted',
    )

    class Meta:
        model = Comment
        fields = []

    @staticmethod
    def filter_include_deleted(queryset, name, value):
        return queryset if value else queryset.filter(deleted_at__isnull=True)
