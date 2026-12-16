from django.db import migrations


OLD_SLUGS = ['django-react', 'nextjs', 'fastapi', 'cli']

NEW_TEMPLATES = [
    {
        'name': 'Hospital Management System',
        'slug': 'hospital-management',
        'description': (
            'A multi-role app for clinics — admin, doctor, patient — '
            'covering appointments, electronic records, and billing. '
            'Stretches you on complex domain modelling, role-based '
            'access, and audit trails that hold up under scrutiny.'
        ),
        'stack': 'Django · React · Postgres',
        'source_repo_full_name': 'blacksmith-exp/hospital-management-system',
        'display_order': 10,
    },
    {
        'name': 'School Portal & Registration',
        'slug': 'school-portal',
        'description': (
            'Course catalog, enrollment, grades, and separate portals '
            'for students, parents, and teachers. Forms-heavy UI, '
            'multi-tenant data per school, and the kind of reporting '
            'admins live in.'
        ),
        'stack': 'Next.js · Prisma · Tailwind',
        'source_repo_full_name': 'blacksmith-exp/school-portal-system',
        'display_order': 20,
    },
    {
        'name': 'Social Media App',
        'slug': 'social-media',
        'description': (
            'Posts, follows, feeds, notifications, DMs. The classic '
            'read-heavy timeline product — good for sharpening feed '
            'ranking, real-time delivery, and the scaling tricks every '
            'consumer app needs.'
        ),
        'stack': 'Django · React · Redis · Channels',
        'source_repo_full_name': 'blacksmith-exp/social-media-app',
        'display_order': 30,
    },
    {
        'name': 'E-commerce Storefront',
        'slug': 'ecommerce-storefront',
        'description': (
            'Products, cart, checkout with Stripe, order management, '
            'and an admin dashboard. Where you build the muscle for '
            'payment integration, inventory state machines, and '
            'conversion-led UX decisions.'
        ),
        'stack': 'Next.js · Stripe · Postgres',
        'source_repo_full_name': 'blacksmith-exp/ecommerce-storefront',
        'display_order': 40,
    },
]


def _replace_templates(apps, schema_editor):
    ProjectTemplate = apps.get_model('projects', 'ProjectTemplate')
    ProjectTemplate.objects.filter(slug__in=OLD_SLUGS).delete()
    for spec in NEW_TEMPLATES:
        ProjectTemplate.objects.update_or_create(
            slug=spec['slug'], defaults=spec,
        )


def _revert_templates(apps, schema_editor):
    ProjectTemplate = apps.get_model('projects', 'ProjectTemplate')
    ProjectTemplate.objects.filter(
        slug__in=[s['slug'] for s in NEW_TEMPLATES],
    ).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0013_template_use_cases'),
    ]

    operations = [
        migrations.RunPython(_replace_templates, _revert_templates),
    ]
