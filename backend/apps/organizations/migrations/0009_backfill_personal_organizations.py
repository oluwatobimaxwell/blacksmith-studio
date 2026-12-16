"""Create a personal Organization for every existing user.

Phase 2 of the workspace-hierarchy refactor — Phase 3 will then point
`Project.organization` at the user's personal org. Idempotent: a user
that somehow already has a personal org (e.g. signal fired between
deployments) is skipped via the `one_personal_org_per_user` partial
unique constraint.
"""

from __future__ import annotations

from django.db import migrations


def _backfill(apps, schema_editor):
    User = apps.get_model('users', 'CustomUser')
    Organization = apps.get_model('organizations', 'Organization')

    existing_owner_ids = set(
        Organization.objects.filter(kind='personal').values_list(
            'created_by_id', flat=True,
        )
    )
    for user in User.objects.exclude(pk__in=existing_owner_ids).iterator():
        first = (user.first_name or '').strip()
        if first:
            name = f"{first}'s workspace"
        else:
            local = (user.email or '').split('@', 1)[0] or 'Personal'
            name = f"{local}'s workspace"
        Organization.objects.create(
            name=name,
            slug=f'personal-{user.pk}',
            kind='personal',
            billing_email='',
            created_by=user,
        )


def _noop_reverse(apps, schema_editor):
    """No-op reverse — we don't auto-delete personal orgs; if Phase 3
    has run there may be projects pointing at them."""


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0008_add_organization_kind'),
        ('users', '0003_customuser_availability'),
    ]

    operations = [
        migrations.RunPython(_backfill, reverse_code=_noop_reverse),
    ]
