"""Backfill per-user read receipts from the legacy single-reader
`ProjectDocument.last_read_at` column, attributed to the project
owner — the only human who could have read anything so far.
"""

from django.db import migrations


def backfill_receipts(apps, schema_editor):
    ProjectDocument = apps.get_model('projects', 'ProjectDocument')
    ProjectDocumentReadReceipt = apps.get_model(
        'projects', 'ProjectDocumentReadReceipt',
    )

    # values() keeps the query to the three columns we need — loading
    # full rows would deserialize the embedding field, which chokes on
    # legacy malformed vectors in some environments.
    rows = (
        ProjectDocument.objects
        .filter(last_read_at__isnull=False)
        .values('pk', 'last_read_at', 'project__user_id')
    )
    receipts = [
        ProjectDocumentReadReceipt(
            document_id=row['pk'],
            user_id=row['project__user_id'],
            last_read_at=row['last_read_at'],
        )
        for row in rows
    ]
    ProjectDocumentReadReceipt.objects.bulk_create(
        receipts, ignore_conflicts=True,
    )


def remove_receipts(apps, schema_editor):
    ProjectDocumentReadReceipt = apps.get_model(
        'projects', 'ProjectDocumentReadReceipt',
    )
    ProjectDocumentReadReceipt.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0040_projectdocumentreadreceipt'),
    ]

    operations = [
        migrations.RunPython(backfill_receipts, remove_receipts),
    ]
