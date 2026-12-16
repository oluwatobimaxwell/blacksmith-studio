from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class MigrationsCheck(InstanceCheck):
    key = 'migrations'
    title = 'Database up to date'
    group = CheckGroup.DATABASE
    kind = CheckKind.REQUIRED

    def run(self, context):
        executor = MigrationExecutor(connection)
        pending = executor.migration_plan(executor.loader.graph.leaf_nodes())
        if pending:
            return CheckFinding.failed(
                f'{len(pending)} database changes are not applied.',
                'Run: docker compose exec backend python manage.py migrate',
            )
        return CheckFinding.passed('Every database change is applied.')
