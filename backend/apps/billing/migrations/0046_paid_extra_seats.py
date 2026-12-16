from django.db import migrations, models
from django.db.models import F


def seats_so_far_were_paid(apps, schema_editor):
    apps.get_model('billing', 'Subscription').objects.update(paid_extra_seats=F('extra_seats'))


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0045_extra_seats'),
    ]

    operations = [
        migrations.AddField(
            model_name='subscription',
            name='paid_extra_seats',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.RunPython(seats_so_far_were_paid, migrations.RunPython.noop),
    ]
