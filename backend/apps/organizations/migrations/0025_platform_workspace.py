"""Blacksmith Experience's own workspace, and the system account that owns it.

It holds AI work we give away, starting with calibration interviews: the work is recorded against it like any
workspace's, so its usage page shows what the free work costs, and the credit meter never charges it. The system
account owns it only because every workspace needs a creator; it cannot sign in.
"""

from django.contrib.auth.hashers import make_password
from django.db import migrations, models

SYSTEM_EMAIL = 'platform@blacksmithexp.dev'
SLUG = 'blacksmith-experience'


def make_platform_workspace(apps, schema_editor):
    CustomUser = apps.get_model('users', 'CustomUser')
    Organization = apps.get_model('organizations', 'Organization')
    owner, _ = CustomUser.objects.get_or_create(
        email=SYSTEM_EMAIL,
        defaults={'first_name': 'Blacksmith Experience', 'is_active': False, 'password': make_password(None)},
    )
    # A database restored from before this migration can hold a real workspace on the slug already.
    slug = f'{SLUG}-platform' if Organization.objects.filter(slug=SLUG, is_platform=False).exists() else SLUG
    Organization.objects.get_or_create(
        is_platform=True, defaults={'name': 'Blacksmith Experience', 'slug': slug, 'created_by': owner},
    )


def remove_platform_workspace(apps, schema_editor):
    apps.get_model('organizations', 'Organization').objects.filter(is_platform=True).delete()
    apps.get_model('users', 'CustomUser').objects.filter(email=SYSTEM_EMAIL).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0024_drop_org_projects'),
        ('users', '0016_profile_cv'),
        # After billing's backfills, which would give its system account a wallet on it.
        ('billing', '0011_repoint_user_subjects_to_personal_org'),
    ]

    operations = [
        migrations.AddField(model_name='organization', name='is_platform', field=models.BooleanField(default=False)),
        migrations.RunPython(make_platform_workspace, remove_platform_workspace),
    ]
