"""Backfill `workspace_id` into legacy notification-receipt contexts.

Receipts dispatched before the workspace was a mandatory field on the
context still carry only `project_id`. Their stored `action_url` also
lacks the `/<workspace>/` segment, so the FE either 404s or leans on
the legacy peel. This migration walks those rows, resolves the
workspace via the referenced project in one bulk lookup, and writes
`workspace_id` into the context — that's the single flag
`repair_action_url` reads on the way out, so the URL surfaces
correctly the next time it's serialized.

Idempotent: rows that already have `workspace_id` are skipped.
Rows whose project row has been deleted are left alone (the FE
legacy peel is the only safety net for them)."""

from __future__ import annotations

from django.db import migrations


def _backfill(apps, schema_editor):
    NotificationReceipt = apps.get_model('notifications', 'NotificationReceipt')
    Project = apps.get_model('projects', 'Project')

    # Chunk to keep memory bounded on prod-sized inboxes.
    project_org: dict[str, str] = {}
    chunk_size = 500
    updates: list = []
    queryset = NotificationReceipt.objects.only('id', 'context').iterator(
        chunk_size=chunk_size,
    )
    for receipt in queryset:
        ctx = receipt.context or {}
        if not isinstance(ctx, dict):
            continue
        if ctx.get('workspace_id'):
            continue
        project_id = ctx.get('project_id')
        if not project_id:
            continue
        pid = str(project_id)
        if pid not in project_org:
            org_id = (
                Project.objects
                .filter(pk=pid)
                .values_list('organization_id', flat=True)
                .first()
            )
            project_org[pid] = str(org_id) if org_id else ''
        workspace_id = project_org[pid]
        if not workspace_id:
            continue
        ctx['workspace_id'] = workspace_id
        receipt.context = ctx
        updates.append(receipt)
        if len(updates) >= chunk_size:
            NotificationReceipt.objects.bulk_update(updates, ['context'])
            updates.clear()
    if updates:
        NotificationReceipt.objects.bulk_update(updates, ['context'])


class Migration(migrations.Migration):

    dependencies = [
        ('notifications', '0006_alter_notificationreceipt_event_kind'),
        ('projects', '0048_alter_projectdocument_created_by_agent_slug'),
    ]

    operations = [
        migrations.RunPython(_backfill, migrations.RunPython.noop),
    ]
