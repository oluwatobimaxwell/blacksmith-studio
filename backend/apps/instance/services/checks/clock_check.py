from django.db import connection
from django.utils import timezone

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

MAX_DRIFT_SECONDS = 60


class ClockCheck(InstanceCheck):
    key = 'clock'
    title = 'Clock'
    group = CheckGroup.CLOCK
    kind = CheckKind.RECOMMENDED

    def run(self, context):
        with connection.cursor() as cursor:
            cursor.execute('SELECT now()')
            database_now = cursor.fetchone()[0]
        drift = abs((timezone.now() - database_now).total_seconds())
        if drift > MAX_DRIFT_SECONDS:
            return CheckFinding.warning(
                f"The server's clock is {round(drift)} seconds from the database's.",
                'Turn on time sync on the server (timedatectl set-ntp true); sign-in tokens fail on a wrong clock.',
            )
        return CheckFinding.passed('The clocks agree.')
