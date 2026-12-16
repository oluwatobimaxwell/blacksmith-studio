"""Everyone in a team workspace is a member: enrol each active manager of a team who is not one yet, so the owner
and admins can be put on its projects."""

from django.db import migrations
from django.utils import timezone


def enrol_team_managers(apps, schema_editor):
    Enrollment = apps.get_model('organizations', 'Enrollment')
    OrganizationManager = apps.get_model('organizations', 'OrganizationManager')
    managers = OrganizationManager.objects.filter(
        organization__kind='team', status='active', user__isnull=False,
    ).select_related('user')
    for manager in managers:
        enrollment = Enrollment.objects.filter(organization_id=manager.organization_id, user_id=manager.user_id).first()
        if enrollment is None:
            Enrollment.objects.create(
                organization_id=manager.organization_id, user_id=manager.user_id,
                invited_email=manager.user.email, status='active', accepted_at=timezone.now(),
            )
        elif enrollment.status != 'active':
            enrollment.status = 'active'
            enrollment.accepted_at = timezone.now()
            enrollment.save(update_fields=['status', 'accepted_at'])


class Migration(migrations.Migration):
    dependencies = [('organizations', '0027_enrollment_invited_role')]

    operations = [migrations.RunPython(enrol_team_managers, migrations.RunPython.noop)]
