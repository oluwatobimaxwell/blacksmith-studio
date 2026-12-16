"""User-facing notification preference categories.

The first six are the toggleable surface in settings (one switch
per category, ~40 events folded into 6 rows in the UI). The last
three — ACCOUNT, BILLING, ACADEMY — are not toggleable: those
events are auth/money/access-grade and ship regardless of mute.

`NON_TOGGLEABLE` lets the preferences serializer + UI hide the
internal-only categories without losing the receipt's category
label in the inbox.
"""

from __future__ import annotations

from django.db import models


class NotificationCategory(models.TextChoices):
    # Toggleable in settings → 6 switches
    SPRINTS = 'sprints', 'Sprints'
    MEETINGS = 'meetings', 'Meetings'
    CHANNELS_DMS = 'channels_dms', 'Channels & DMs'
    REVIEWS_GROWTH = 'reviews_growth', 'Reviews & growth'
    DOCS = 'docs', 'Docs'
    # A studio chat that needs its developer: a question, a finished reply, a stop, a review.
    STUDIO = 'studio', 'Studio'
    # The one morning email. Folds team activity, unread DMs, unread
    # docs, overdue sprints and unclaimed work into a single send, so
    # it needs a mute of its own rather than borrowing one of the
    # four categories whose content it carries.
    DIGEST = 'digest', 'Daily digest'
    # Entering a challenge is opting into a competition with money on
    # it, so the records of that entry — the confirmation, the result,
    # the payout — set `bypass_preferences` and ship regardless. What
    # this switch actually mutes is the coaching: the mid-window nudge
    # that says the breadth gate is about to cost them everything.
    CHALLENGES = 'challenges', 'Challenges'

    # Non-toggleable — auth/billing/academy emails ship regardless
    # of user preference (security + access recovery + ledger).
    ACCOUNT = 'account', 'Account'
    BILLING = 'billing', 'Billing'
    ACADEMY = 'academy', 'Academy'
    # Applying to a job, and hearing of applications: records of what
    # was shared and with whom, so they ship regardless.
    JOBS = 'jobs', 'Jobs'


# Categories the user can mute in the FE preferences screen. The
# rest are kept for taxonomy + inbox grouping but never surfaced as
# a toggle (security/billing/academy can't be opted out of).
TOGGLEABLE_CATEGORIES: tuple[str, ...] = (
    NotificationCategory.CHALLENGES,
    NotificationCategory.SPRINTS,
    NotificationCategory.MEETINGS,
    NotificationCategory.CHANNELS_DMS,
    NotificationCategory.REVIEWS_GROWTH,
    NotificationCategory.DOCS,
    NotificationCategory.STUDIO,
    NotificationCategory.DIGEST,
)

NON_TOGGLEABLE_CATEGORIES: tuple[str, ...] = (
    NotificationCategory.ACCOUNT,
    NotificationCategory.BILLING,
    NotificationCategory.ACADEMY,
    NotificationCategory.JOBS,
)
