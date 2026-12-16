# The old team-project model and everything hung off it. Teams run on
# ordinary projects now; nothing has written these since.

from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0023_drop_seat_override'),
    ]

    operations = [
        migrations.DeleteModel(name='StandupSummary'),
        migrations.DeleteModel(name='OrgProjectInvite'),
        migrations.DeleteModel(name='OrgProjectMembership'),
        migrations.DeleteModel(name='OrgProject'),
    ]
