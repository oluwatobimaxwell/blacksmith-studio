"""Every team workspace gets the apps that ship with Studio, as a new one does."""

from django.db import migrations

BUILT_IN_KEYS = (
    'studio.tickets',
    'studio.artifacts',
    'studio.code',
    'studio.changes',
    'studio.test-cases',
    'studio.reviews',
    'studio.security',
    'studio.previews',
    'studio.infrastructures',
    'studio.go-live',
    'studio.doc',
    'studio.page',
    'studio.whiteboard',
    'studio.sheet',
    'studio.slides',
    'studio.data',
    'studio.design',
    'studio.design-system',
)


def install_built_ins(apps, schema_editor):
    App = apps.get_model('studio_apps', 'App')
    AppInstallation = apps.get_model('studio_apps', 'AppInstallation')
    Organization = apps.get_model('organizations', 'Organization')
    built_ins = [App.objects.get_or_create(key=key, defaults={'is_built_in': True})[0] for key in BUILT_IN_KEYS]
    AppInstallation.objects.bulk_create(
        [
            AppInstallation(organization=organization, app=app)
            for organization in Organization.objects.filter(kind='team')
            for app in built_ins
        ],
        ignore_conflicts=True,
    )


class Migration(migrations.Migration):
    dependencies = [
        ('studio_apps', '0001_initial'),
    ]

    operations = [migrations.RunPython(install_built_ins, migrations.RunPython.noop)]
