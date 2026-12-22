from __future__ import annotations

from utils.date_window import DateWindowParamsSerializer

# Three years, so "all time" on a long project still fits in month
# buckets, without letting a custom range ask for thousands of points.
MAX_SPAN_DAYS = 1096


class ProjectDashboardQueryParamsSerializer(DateWindowParamsSerializer):
    max_span_days = MAX_SPAN_DAYS
