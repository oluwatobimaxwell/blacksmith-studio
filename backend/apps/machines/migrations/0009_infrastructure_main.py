from django.db import migrations, models
import django.db.models.deletion


def first_managers(apps, schema_editor):
    Infrastructure = apps.get_model('machines', 'Infrastructure')
    Machine = apps.get_model('machines', 'Machine')
    for infrastructure in Infrastructure.objects.all():
        first = Machine.objects.filter(infrastructure=infrastructure, role='manager').order_by('created_at').first()
        if first is not None:
            Infrastructure.objects.filter(pk=infrastructure.pk).update(main=first)


class Migration(migrations.Migration):

    dependencies = [
        ('machines', '0008_machine_swarm_error'),
    ]

    operations = [
        migrations.AddField(
            model_name='infrastructure',
            name='main',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='machines.machine'),
        ),
        migrations.AddField(
            model_name='infrastructure',
            name='handing_to',
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name='+', to='machines.machine'),
        ),
        migrations.AddField(
            model_name='infrastructure',
            name='removes_main',
            field=models.BooleanField(default=False),
        ),
        migrations.AddField(
            model_name='infrastructure',
            name='handover_error',
            field=models.CharField(blank=True, default='', max_length=300),
        ),
        migrations.RunPython(first_managers, migrations.RunPython.noop),
    ]
