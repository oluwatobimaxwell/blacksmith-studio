import django, os
os.environ.setdefault('DJANGO_SETTINGS_MODULE','config.settings')
django.setup()
from django.db import connection
from django.db.migrations.recorder import MigrationRecorder
with connection.cursor() as c:
    cols = [d.name for d in connection.introspection.get_table_description(c, 'sprints_taskrun')]
    cols2 = [d.name for d in connection.introspection.get_table_description(c, 'sandboxes_sandboxoperation')]
applied = set(MigrationRecorder(connection).applied_migrations())
print('RESULT phase:', 'phase' in cols)
print('RESULT milestone:', 'milestone' in cols2)
print('RESULT sprints0038:', [n for a,n in applied if a=='sprints' and n.startswith('0038')])
