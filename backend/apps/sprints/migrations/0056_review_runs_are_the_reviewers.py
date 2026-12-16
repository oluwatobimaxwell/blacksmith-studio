from django.db import migrations


def reviewer_runs_reviews(apps, schema_editor):
    """A review run named the teammate it reviewed; it names who runs it now."""
    TaskRun = apps.get_model('sprints', 'TaskRun')
    TaskRun.objects.filter(kind='review').exclude(agent_slug='lars').update(agent_slug='lars')


class Migration(migrations.Migration):
    dependencies = [('sprints', '0055_run_pr_status')]

    operations = [migrations.RunPython(reviewer_runs_reviews, migrations.RunPython.noop)]
