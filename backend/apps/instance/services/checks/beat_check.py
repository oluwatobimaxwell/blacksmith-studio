from apps.instance.services.checks.beat_heartbeat import BeatHeartbeat
from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck


class BeatCheck(InstanceCheck):
    key = 'beat'
    title = 'Scheduler'
    group = CheckGroup.QUEUES
    kind = CheckKind.REQUIRED

    def run(self, context):
        if not BeatHeartbeat.is_beating():
            return CheckFinding.failed(
                'The scheduler has not run in the last three minutes, so nightly scans and reminders stop.',
                'Start it: docker compose up -d beat. A fresh install may take a minute to show here.',
            )
        return CheckFinding.passed('The scheduler is running.')
