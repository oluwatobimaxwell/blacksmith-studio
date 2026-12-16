"""What users tells other apps, without knowing who listens.

`profile_cv_changed` is sent when someone puts a CV on their profile, replaces it or takes it off: kwargs `user`. A
verification of the old one lapses.

`account_erased` is sent while an account is being erased, in the same transaction: kwargs `user`. Each app deletes what
it keeps that was theirs alone, and an error there stops the erasing.
"""

from __future__ import annotations

from django.dispatch import Signal

__all__ = ['account_erased', 'profile_cv_changed']

account_erased = Signal()
profile_cv_changed = Signal()
