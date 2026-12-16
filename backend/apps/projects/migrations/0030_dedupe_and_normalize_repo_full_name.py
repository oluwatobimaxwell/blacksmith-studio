from collections import defaultdict

from django.db import migrations


def forwards(apps, schema_editor):
    from apps.projects.services import RepoDedupe

    Project = apps.get_model('projects', 'Project')

    for project in Project.objects.exclude(repo_full_name='').iterator():
        normalized = project.repo_full_name.strip().lower()
        if normalized != project.repo_full_name:
            project.repo_full_name = normalized
            project.save(update_fields=['repo_full_name'])

    grouped = defaultdict(list)
    rows = Project.objects.exclude(repo_full_name='').values(
        'id', 'user_id', 'repo_full_name', 'setup_status', 'updated_at',
    )
    for row in rows:
        grouped[(row['user_id'], row['repo_full_name'])].append(row)

    for siblings in grouped.values():
        if len(siblings) < 2:
            continue
        _, drop_ids = RepoDedupe.pick_keeper(siblings)
        if drop_ids:
            Project.objects.filter(id__in=drop_ids).update(repo_full_name='')


class Migration(migrations.Migration):
    dependencies = [
        ('projects', '0029_projectnote'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
