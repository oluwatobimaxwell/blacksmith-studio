from django.db import DatabaseError, connection, transaction

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class VectorExtensionCheck(InstanceCheck):
    key = 'vector_extension'
    title = 'Vector search extension'
    group = CheckGroup.DATABASE
    kind = CheckKind.REQUIRED

    def run(self, context):
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM pg_available_extensions WHERE name = 'vector'")
            available = cursor.fetchone() is not None
        if not available:
            return CheckFinding.failed(
                'The database has no vector extension.',
                'Install pgvector on the database server, or use the database the installer bundles.',
            )
        if not self._can_enable():
            return CheckFinding.failed(
                'The database user may not turn on the vector extension.',
                'Run CREATE EXTENSION vector once as an administrator of the database, then check again.',
            )
        return CheckFinding.passed('The vector extension is available.')

    @staticmethod
    def _can_enable() -> bool:
        """Whether the migrations will be allowed to turn the extension on:
        already on, or turned on here and rolled back."""
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1 FROM pg_extension WHERE extname = 'vector'")
            if cursor.fetchone() is not None:
                return True
        try:
            with transaction.atomic():
                with connection.cursor() as cursor:
                    cursor.execute('CREATE EXTENSION vector')
                transaction.set_rollback(True)
        except DatabaseError:
            return False
        return True
