import django.core.validators
from django.db import migrations, models


def copy_live_preview_limits(apps, schema_editor):
    """Each plan's live-preview limit moves from its limit row onto the plan."""
    Plan = apps.get_model('billing', 'Plan')
    PlanLimit = apps.get_model('billing', 'PlanLimit')
    for limit in PlanLimit.objects.filter(kind='live_previews'):
        Plan.objects.filter(pk=limit.plan_id).update(max_live_previews=limit.value)


class Migration(migrations.Migration):
    """Every plan includes every feature. A plan now says which workspace
    kind it is for, its credits, its top-up discount, and its previews;
    feature switches, limits, seats and the settings nothing read go."""

    dependencies = [
        ('billing', '0037_drop_sprint_limit'),
    ]

    operations = [
        migrations.AddField(
            model_name='plan',
            name='max_live_previews',
            field=models.PositiveIntegerField(blank=True, null=True),
        ),
        migrations.AddField(
            model_name='plan',
            name='topup_discount_percent',
            field=models.PositiveSmallIntegerField(default=0, validators=[django.core.validators.MaxValueValidator(100)]),
        ),
        migrations.RunPython(copy_live_preview_limits, migrations.RunPython.noop),
        migrations.RenameField(model_name='plan', old_name='audience', new_name='workspace_kind'),
        migrations.AlterField(
            model_name='plan',
            name='workspace_kind',
            field=models.CharField(choices=[('personal', 'Personal'), ('team', 'Team'), ('school', 'School or bootcamp'), ('hiring', 'Hiring')], max_length=20),
        ),
        migrations.RemoveField(model_name='plan', name='billed_per_seat'),
        migrations.RemoveField(model_name='plan', name='min_seats'),
        migrations.RemoveField(model_name='plan', name='pooled_credits'),
        migrations.RemoveField(model_name='plan', name='review_digest_mode'),
        migrations.RemoveField(model_name='plan', name='rollover_days'),
        migrations.RemoveField(model_name='subscription', name='seat_count'),
        migrations.DeleteModel(name='PlanFeature'),
        migrations.DeleteModel(name='PlanLimit'),
    ]
