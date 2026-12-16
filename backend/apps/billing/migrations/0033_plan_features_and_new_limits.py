"""The features a plan can switch off, and the people and preview limits.

Every existing plan gets every feature, so nothing anyone uses today
switches off. Certificates too: no plan was refused them before. Premium
models stop being a plan feature; credits pay for AI work. The new limits,
and members per workspace on the personal plans, go on the plans this
repository seeded; a plan staff made stays unlimited until they set one.
"""

from django.db import migrations, models

NEW_FEATURES = ('code_review', 'live_preview', 'team_meetings', 'certificates')

NEW_LIMITS = {
    'trial': {'people_per_project': 2, 'live_previews': 1, 'seats': 1},
    'school_trial': {'people_per_project': 5, 'live_previews': 20},
    'hiring_trial': {'people_per_project': 1, 'live_previews': 10, 'candidates_at_a_time': 10},
    'free': {'people_per_project': 1, 'live_previews': 0, 'seats': 0},
    'lite': {'people_per_project': 2, 'live_previews': 1, 'seats': 1},
    'plus': {'people_per_project': 2, 'live_previews': 1, 'seats': 2},
    'max': {'people_per_project': 3, 'live_previews': 2, 'seats': 4},
    'pro': {'people_per_project': 3, 'live_previews': 2, 'seats': 4},
    'team_plus': {'people_per_project': 5},
    'team_max': {'people_per_project': 5},
}


def add(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanFeature = apps.get_model('billing', 'PlanFeature')
    PlanLimit = apps.get_model('billing', 'PlanLimit')
    PlanFeature.objects.filter(kind='premium_models').delete()
    for plan in Plan.objects.all():
        for kind in NEW_FEATURES:
            PlanFeature.objects.get_or_create(plan=plan, kind=kind)
        for kind, value in NEW_LIMITS.get(plan.slug, {}).items():
            PlanLimit.objects.get_or_create(plan=plan, kind=kind, defaults={'value': value})


class Migration(migrations.Migration):
    dependencies = [('billing', '0032_school_and_hiring_trials')]

    operations = [
        migrations.AlterField(
            model_name='planfeature',
            name='kind',
            field=models.CharField(choices=[('code_review', 'Code review'), ('live_preview', 'Live preview'), ('team_meetings', 'Team meetings'), ('priority_queue', 'Priority queue'), ('certificates', 'Certificates')], max_length=40),
        ),
        migrations.AlterField(
            model_name='planlimit',
            name='kind',
            field=models.CharField(choices=[('active_projects', 'Active projects'), ('active_sprints', 'Active sprints'), ('concurrent_voice', 'Concurrent voice calls'), ('seats', 'Members per workspace'), ('people_per_project', 'People per project'), ('live_previews', 'Live previews'), ('candidates_at_a_time', 'Applicants at a time')], max_length=40),
        ),
        migrations.RunPython(add, migrations.RunPython.noop),
    ]
