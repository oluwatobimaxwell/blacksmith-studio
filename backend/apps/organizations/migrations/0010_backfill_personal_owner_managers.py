"""Seed an active Owner `OrganizationManager` row for every existing
personal org.

Personal orgs are self-owned by definition, but the earlier
`PersonalOrganizationService` skipped creating the manager row — the
`created_by` FK was treated as sufficient. That special case forced
every capability check on a personal org to grow a fallback branch
(`IsOrgManager` peeking at `created_by`, `validate_organization`
branching on `is_personal`, `useWorkspaceManagement` treating the
caller as owner without asking the backend).

This migration collapses the special case: every personal org gets
a real manager row so the capability layer is the single source of
truth. `PersonalOrganizationService.ensure_for` already creates the
row for new signups; this backfills the ones that predate that
change.

Idempotent via `get_or_create` on `(organization, user)`.
"""

from __future__ import annotations

from django.db import migrations
from django.utils import timezone


def _backfill(apps, schema_editor):
    Organization = apps.get_model('organizations', 'Organization')
    OrganizationManager = apps.get_model(
        'organizations', 'OrganizationManager',
    )

    personals = Organization.objects.filter(kind='personal').select_related(
        'created_by',
    )
    for org in personals.iterator():
        if org.created_by_id is None:
            continue
        OrganizationManager.objects.get_or_create(
            organization=org,
            user_id=org.created_by_id,
            defaults={
                'role': 'owner',
                'status': 'active',
                'invited_email': org.created_by.email,
                'accepted_at': timezone.now(),
            },
        )


def _noop_reverse(apps, schema_editor):
    """No-op reverse — dropping owner rows on personal orgs would
    break every subsequent capability check. Callers reversing this
    can rebuild via `PersonalOrganizationService.ensure_for` if
    needed."""


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0009_backfill_personal_organizations'),
    ]

    operations = [
        migrations.RunPython(_backfill, reverse_code=_noop_reverse),
    ]
