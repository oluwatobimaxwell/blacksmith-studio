"""Backfill every existing project's `organization` with the owner's
personal Organization.

Phase 2 already populated personal orgs for every user. This step
points each project at the owner's personal org. The next migration
flips `organization` to NOT NULL once this lands.
"""

from __future__ import annotations

from django.db import migrations


def _backfill(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Organization = apps.get_model('organizations', 'Organization')

    personal_by_user = {
        owner_id: org_id
        for org_id, owner_id in Organization.objects.filter(
            kind='personal',
        ).values_list('id', 'created_by_id')
    }

    pending = list(
        Project.objects.filter(organization__isnull=True).values_list(
            'id', 'user_id',
        )
    )
    for project_id, user_id in pending:
        org_id = personal_by_user.get(user_id)
        if org_id is None:
            raise RuntimeError(
                f'Project {project_id} has no personal org for user '
                f'{user_id} — Phase 2 backfill must run first.'
            )
        Project.objects.filter(pk=project_id).update(organization_id=org_id)


def _noop_reverse(apps, schema_editor):
    """No-op reverse — we don't null out projects on rollback because
    the NOT NULL alter hasn't run yet at this migration's level."""


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0032_add_project_organization_fk'),
        ('organizations', '0009_backfill_personal_organizations'),
    ]

    operations = [
        migrations.RunPython(_backfill, reverse_code=_noop_reverse),
    ]
