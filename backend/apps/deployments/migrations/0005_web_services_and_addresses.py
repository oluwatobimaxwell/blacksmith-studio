from django.db import migrations, models


def carry_over(apps, schema_editor):
    """The one web service a setup had becomes the first of its list; the one address a deploy had, the first of its."""
    DeploySetup = apps.get_model('deployments', 'DeploySetup')
    Deployment = apps.get_model('deployments', 'Deployment')
    for setup in DeploySetup.objects.exclude(web_service=''):
        if setup.web_port:
            setup.web_services = [{'service': setup.web_service, 'port': setup.web_port}]
            setup.save(update_fields=['web_services'])
    for deployment in Deployment.objects.exclude(host=''):
        service = deployment.environment.project.deploy_setup.web_service if deployment.environment_id else ''
        deployment.addresses = [{'service': service or 'web', 'host': deployment.host}]
        deployment.save(update_fields=['addresses'])


class Migration(migrations.Migration):

    dependencies = [
        ('deployments', '0004_deployment_branch_deployment_commit_message_and_more'),
    ]

    operations = [
        migrations.AddField(
            model_name='deployment',
            name='addresses',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.AddField(
            model_name='deploysetup',
            name='web_services',
            field=models.JSONField(blank=True, default=list),
        ),
        migrations.RunPython(carry_over, migrations.RunPython.noop),
        migrations.RemoveField(
            model_name='deployment',
            name='host',
        ),
        migrations.RemoveField(
            model_name='deploysetup',
            name='web_port',
        ),
        migrations.RemoveField(
            model_name='deploysetup',
            name='web_service',
        ),
    ]
