import logging

from django.db import OperationalError, connection

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

MIN_POSTGRES = 15

logger = logging.getLogger(__name__)


class DatabaseCheck(InstanceCheck):
    key = 'database'
    title = 'Database'
    group = CheckGroup.DATABASE
    kind = CheckKind.REQUIRED

    def run(self, context):
        if connection.vendor != 'postgresql':
            return CheckFinding.failed(
                f'The database is {connection.vendor}, not PostgreSQL.',
                'Point DATABASE_URL at the PostgreSQL the stack runs.',
            )
        try:
            connection.ensure_connection()
        except OperationalError:
            logger.warning('database check: could not connect', exc_info=True)
            return CheckFinding.failed(
                'Could not connect to the database.',
                'Check the host, port, user, password and database name in DATABASE_URL, and that this server can reach it.',
            )
        major = connection.pg_version // 10000
        if major < MIN_POSTGRES:
            return CheckFinding.failed(
                f'PostgreSQL {major} is too old.',
                f'Run PostgreSQL {MIN_POSTGRES} or newer: the stack ships pgvector/pgvector:pg16.',
            )
        return CheckFinding.passed(f'Connected to PostgreSQL {major}.')
