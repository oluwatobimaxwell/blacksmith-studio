from django.db import migrations


SEED_TEMPLATES = [
    {
        'name': 'Django + React monorepo',
        'slug': 'django-react',
        'description': 'A batteries-included monorepo with a DRF backend, a Vite + React frontend, and OpenAPI-driven type sync between them.',
        'stack': 'Django · DRF · React · Vite',
        'source_repo_full_name': 'blacksmith-org/starter-django-react',
        'icon_slug': 'django-react',
        'display_order': 10,
    },
    {
        'name': 'Next.js full-stack',
        'slug': 'nextjs',
        'description': 'Next.js (App Router) with server actions, Prisma, and Tailwind. Single deployment target, server-rendered.',
        'stack': 'Next.js · Prisma · Tailwind',
        'source_repo_full_name': 'blacksmith-org/starter-nextjs',
        'icon_slug': 'nextjs',
        'display_order': 20,
    },
    {
        'name': 'FastAPI service',
        'slug': 'fastapi',
        'description': 'A thin Python service with FastAPI, SQLAlchemy, and pytest. Good for backend-only apprenticeships.',
        'stack': 'FastAPI · SQLAlchemy · pytest',
        'source_repo_full_name': 'blacksmith-org/starter-fastapi',
        'icon_slug': 'fastapi',
        'display_order': 30,
    },
    {
        'name': 'CLI tool',
        'slug': 'cli',
        'description': 'A Python CLI scaffolded with Click and packaged with hatch. For projects whose surface is a terminal binary.',
        'stack': 'Python · Click · hatch',
        'source_repo_full_name': 'blacksmith-org/starter-cli',
        'icon_slug': 'cli',
        'display_order': 40,
    },
]


def _seed_templates(apps, schema_editor):
    ProjectTemplate = apps.get_model('projects', 'ProjectTemplate')
    for spec in SEED_TEMPLATES:
        ProjectTemplate.objects.update_or_create(
            slug=spec['slug'], defaults=spec,
        )


def _unseed_templates(apps, schema_editor):
    ProjectTemplate = apps.get_model('projects', 'ProjectTemplate')
    ProjectTemplate.objects.filter(
        slug__in=[s['slug'] for s in SEED_TEMPLATES],
    ).delete()


def _map_steps(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    # The old `install-app` was the very first step. Rename it to the
    # new ceremony entry point so dev rows roll forward cleanly. We
    # don't touch projects already past `install-app`.
    Project.objects.filter(setup_step='install-app').update(
        setup_step='pick-source',
    )
    Project.objects.filter(setup_step='scaffolding').update(
        setup_step='verify',
    )


def _unmap_steps(apps, schema_editor):
    Project = apps.get_model('projects', 'Project')
    Project.objects.filter(setup_step='pick-source').update(
        setup_step='install-app',
    )
    Project.objects.filter(setup_step='verify').update(
        setup_step='scaffolding',
    )


class Migration(migrations.Migration):

    dependencies = [
        ('projects', '0011_project_template'),
    ]

    operations = [
        migrations.RunPython(_seed_templates, _unseed_templates),
        migrations.RunPython(_map_steps, _unmap_steps),
    ]
