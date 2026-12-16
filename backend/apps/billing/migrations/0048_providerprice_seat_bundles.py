from django.db import migrations, models
from django.db.models import F, Q


def catalog_amount_from_charge(apps, schema_editor):
    """Every price so far is Stripe's, charged in the catalog currency."""
    ProviderPrice = apps.get_model('billing', 'ProviderPrice')
    ProviderPrice.objects.update(catalog_amount_minor=F('amount_minor'))


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0047_no_workspace_trial_plans'),
    ]

    operations = [
        migrations.AddField(
            model_name='providerprice',
            name='catalog_amount_minor',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.AddField(
            model_name='providerprice',
            name='extra_seats',
            field=models.PositiveIntegerField(default=0),
        ),
        migrations.RunPython(catalog_amount_from_charge, migrations.RunPython.noop),
        migrations.RemoveConstraint(
            model_name='providerprice',
            name='billing_providerprice_one_active',
        ),
        migrations.AddConstraint(
            model_name='providerprice',
            constraint=models.UniqueConstraint(
                condition=Q(active=True),
                fields=('plan_price', 'provider', 'extra_seats'),
                name='billing_providerprice_one_active',
            ),
        ),
    ]
