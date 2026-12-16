"""HTTP surface for `apps.notifications`.

Three resources, one module each:
  - `counts`      — the aggregate badge counts the sidebar reads.
  - `receipts`    — the in-app inbox (list + mark-read).
  - `preferences` — per-user, per-category email toggles.
"""

from .counts import NotificationCountsView
from .preferences import NotificationPreferenceView
from .receipts import NotificationReceiptViewSet

__all__ = [
    'NotificationCountsView',
    'NotificationPreferenceView',
    'NotificationReceiptViewSet',
]
