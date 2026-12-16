"""Backfill one active owner membership per existing project.

Owners inherit the project's archetype/specialization and are stamped
onboarded — their setup ran through the project-level ceremony long
before memberships existed.
"""

from django.db import migrations
from django.utils import timezone


def backfill_owner_memberships(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    ProjectMembership = apps.get_model('projects', 'ProjectMembership')

    now = timezone.now()
    memberships = [
        ProjectMembership(
            project_id=project.pk,
            user_id=project.user_id,
            archetype=project.archetype,
            specialization=project.specialization,
            onboarding_completed_at=now,
        )
        for project in Project.objects.all().only(
            'pk', 'user_id', 'archetype', 'specialization',
        )
        if not ProjectMembership.objects.filter(
            project_id=project.pk, user_id=project.user_id,
            removed_at__isnull=True,
        ).exists()
    ]
    ProjectMembership.objects.bulk_create(memberships, ignore_conflicts=True)


def remove_owner_memberships(apps, schema_editor):
    ProjectMembership = apps.get_model('projects', 'ProjectMembership')
    ProjectMembership.objects.all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0038_projectmembership'),
    ]

    operations = [
        migrations.RunPython(
            backfill_owner_memberships, remove_owner_memberships,
        ),
    ]
