from django.db import migrations


# Maps each template slug to its real source repo (under the
# `blacksmith-exp` GitHub org). Re-running this migration is a no-op
# on the new values; reverting puts the placeholder URLs back so
# `0014`'s _revert_templates also rolls cleanly.

REPO_BY_SLUG = {
    'hospital-management': 'blacksmith-exp/hospital-management-system',
    'school-portal': 'blacksmith-exp/school-portal-system',
    'social-media': 'blacksmith-exp/social-media-app',
    'ecommerce-storefront': 'blacksmith-exp/ecommerce-storefront',
}

OLD_REPO_BY_SLUG = {
    'hospital-management': 'blacksmith-org/starter-hospital-management',
    'school-portal': 'blacksmith-org/starter-school-portal',
    'social-media': 'blacksmith-org/starter-social-media',
    'ecommerce-storefront': 'blacksmith-org/starter-ecommerce',
}


def _apply(apps, schema_editor, mapping):
    ProjectTemplate = apps.get_model('projects', 'ProjectTemplate')
    for slug, repo in mapping.items():
        ProjectTemplate.objects.filter(slug=slug).update(
            source_repo_full_name=repo,
        )


def _forward(apps, schema_editor):
    _apply(apps, schema_editor, REPO_BY_SLUG)


def _backward(apps, schema_editor):
    _apply(apps, schema_editor, OLD_REPO_BY_SLUG)


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0015_template_logo_url'),
    ]

    operations = [
        migrations.RunPython(_forward, _backward),
    ]
