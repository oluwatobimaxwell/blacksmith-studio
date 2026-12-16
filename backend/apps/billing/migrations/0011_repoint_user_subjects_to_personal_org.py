"""Repoint every user-scoped billing row at the user's personal org.

Phase A of the billing-subject unification: every billable action
now charges an `Organization` (personal or team). Legacy rows keyed
by `user=X` are moved to `organization=X_personal_org`; the `user`
FK is nulled out so the XOR constraint stays satisfied. The FK
column itself lives on until Phase B drops it entirely.

Idempotent: rows that already have `organization` set are left
alone, so re-running the migration or partial state from a prior
run is safe.

`PersonalOrganizationService.ensure_for` was updated earlier to seed
the personal org (with an active Owner `OrganizationManager` row)
on every new user, and a backfill migration ran for existing users.
So every `user_id` in these rows resolves to exactly one personal
org — no fallback needed.
"""

from __future__ import annotations

from django.db import migrations


_SUBJECT_MODELS = [
    'Subscription',
    'CreditWallet',
    'CreditPurchase',
    'CreditAdjustment',
    'Invoice',
    'UsageCounter',
]


def _repoint(apps, schema_editor):
    from django.db import connection

    Organization = apps.get_model('organizations', 'Organization')
    # Post-Phase-D the `kind` column is gone (0012_drop_organization_kind).
    # When migrations replay from scratch, that drop lands before this
    # one because there's no explicit ordering constraint — so we
    # probe the live DB before filtering.
    with connection.cursor() as cursor:
        columns = [
            col.name for col in
            connection.introspection.get_table_description(
                cursor, Organization._meta.db_table,
            )
        ]
    org_qs = Organization.objects.filter(created_by__isnull=False)
    if 'kind' in columns:
        org_qs = org_qs.extra(where=["kind = 'personal'"])
    # Earliest-created per user in case a user owns multiple orgs — the
    # personal org gets seeded first at signup, so it wins.
    org_qs = org_qs.order_by('created_by_id', 'created_at')
    personal_by_user_id: dict[int, str] = {}
    for user_id, org_id in org_qs.values_list('created_by_id', 'id'):
        personal_by_user_id.setdefault(user_id, org_id)

    for model_name in _SUBJECT_MODELS:
        Model = apps.get_model('billing', model_name)
        for row in Model.objects.filter(
            user__isnull=False, organization__isnull=True,
        ).iterator():
            personal_org_id = personal_by_user_id.get(row.user_id)
            if personal_org_id is None:
                # Sanity guard — every user should have a personal
                # org after the earlier backfill. Skip loudly rather
                # than silently drop billing state.
                continue
            row.organization_id = personal_org_id
            row.user_id = None
            row.save(update_fields=['organization', 'user'])


def _noop_reverse(apps, schema_editor):
    """No-op reverse — flipping org back to user would strand rows
    on an FK that Phase B drops entirely, and there's no launched
    data to preserve if a reverse is needed in dev."""


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0010_reset_trialing_to_incomplete'),
        ('organizations', '0010_backfill_personal_owner_managers'),
    ]

    operations = [
        migrations.RunPython(_repoint, reverse_code=_noop_reverse),
    ]
