"""Aggregate URL config for `apps.notifications`.

One module per resource so adding a new endpoint is one new file
plus a line here. Mounted under `/api/notifications/` by
`config/urls.py`."""

from . import counts, preferences, receipts

app_name = 'notifications'

urlpatterns = [
    *counts.urlpatterns,
    *preferences.urlpatterns,
    *receipts.urlpatterns,
]
