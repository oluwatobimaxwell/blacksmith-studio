import django.db.models.deletion
import uuid
from django.db import migrations, models


def copy_invited_project(apps, schema_editor):
    Enrollment = apps.get_model('organizations', 'Enrollment')
    InvitedProject = apps.get_model('organizations', 'InvitedProject')
    InvitedProject.objects.bulk_create(
        InvitedProject(enrollment_id=pk, project_id=project_id)
        for pk, project_id in Enrollment.objects.filter(invited_to_project__isnull=False).values_list('pk', 'invited_to_project_id')
    )


def restore_invited_project(apps, schema_editor):
    Enrollment = apps.get_model('organizations', 'Enrollment')
    InvitedProject = apps.get_model('organizations', 'InvitedProject')
    for seat in InvitedProject.objects.order_by('-created_at'):
        Enrollment.objects.filter(pk=seat.enrollment_id).update(invited_to_project_id=seat.project_id)


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0030_disciplines'),
        ('projects', '0092_membership_discipline'),
    ]

    operations = [
        migrations.CreateModel(
            name='InvitedProject',
            fields=[
                ('id', models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ('created_at', models.DateTimeField(auto_now_add=True)),
                ('updated_at', models.DateTimeField(auto_now=True)),
                ('enrollment', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='invited_projects', to='organizations.enrollment')),
                ('project', models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name='invited_members', to='projects.project')),
            ],
            options={'ordering': ['created_at']},
        ),
        migrations.AddConstraint(
            model_name='invitedproject',
            constraint=models.UniqueConstraint(fields=('enrollment', 'project'), name='invited_project_once_per_invite'),
        ),
        migrations.RunPython(copy_invited_project, restore_invited_project),
        migrations.RemoveField(model_name='enrollment', name='invited_to_project'),
    ]
