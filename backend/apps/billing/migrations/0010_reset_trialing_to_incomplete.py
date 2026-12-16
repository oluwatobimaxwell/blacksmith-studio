"""Reset existing dev-DB subscriptions that auto-trialed onto Plus
back to INCOMPLETE shells.

Before this commit, the post-save signal auto-provisioned every new
user onto Plus in trialing status. The new flow has the user pick a
plan first — the post-save signal just creates a shell, and trial
activation happens when the user hits the Plans page.

For dev databases that already have trialing rows from the old flow,
we need to roll them back to INCOMPLETE so the user is forced through
the new picker.

Subscriptions with a real Paystack subscription id are left alone —
those represent users who actually converted and are paying. Only
the placeholder trialing rows get reset.

Pre-launch product — safe to reset all dev data.
"""

from django.db import migrations


def forwards(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')

    # Only touch trialing subs without a Paystack subscription id.
    Subscription.objects.filter(
        status='trialing',
        provider_subscription_id='',
    ).update(
        status='incomplete',
        trial_end=None,
    )


def reverse(apps, schema_editor):
    # No rollback — the new signup flow is the source of truth.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0009_backfill_v2_slugs_to_v3'),
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
