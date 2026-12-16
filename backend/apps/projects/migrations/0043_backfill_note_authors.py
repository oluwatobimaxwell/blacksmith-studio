"""Attribute pre-existing UI-sourced notes to the project owner — the
only human who could have captured them in the single-user era.
Agent/system-sourced rows stay authorless on purpose.
"""

from django.db import migrations


def backfill_note_authors(apps, schema_editor):
    ProjectNote = apps.get_model('projects', 'ProjectNote')
    Project = apps.get_model('projects', 'Project')

    owner_by_project = dict(
        Project.objects.values_list('pk', 'user_id'),
    )
    notes = ProjectNote.objects.filter(
        created_by_user__isnull=True, source='ui',
    ).only('pk', 'project_id')
    for note in notes:
        note.created_by_user_id = owner_by_project.get(note.project_id)
    ProjectNote.objects.bulk_update(notes, ['created_by_user'])


def clear_note_authors(apps, schema_editor):
    ProjectNote = apps.get_model('projects', 'ProjectNote')
    ProjectNote.objects.update(created_by_user=None)


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0042_projectnote_created_by_user'),
    ]

    operations = [
        migrations.RunPython(backfill_note_authors, clear_note_authors),
    ]
