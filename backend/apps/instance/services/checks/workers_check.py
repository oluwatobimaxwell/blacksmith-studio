from config.celery import celery_app

from apps.instance.services.checks.check_finding import CheckFinding
from apps.instance.services.checks.check_group import CheckGroup
from apps.instance.services.checks.check_kind import CheckKind
from apps.instance.services.checks.instance_check import InstanceCheck

#: The queues an instance needs a worker on, each with the service that runs it: everyday jobs, agents' runs and
#: reading code, review replies, and moving sandboxes to the bucket.
QUEUES = {'celery': 'worker', 'codebase': 'codebase', 'reply': 'replies', 'transfer': 'transfer'}


class WorkersCheck(InstanceCheck):
    key = 'workers'
    title = 'Background workers'
    group = CheckGroup.QUEUES
    kind = CheckKind.REQUIRED
    timeout = 8

    def run(self, context):
        answered = celery_app.control.inspect(timeout=3).active_queues() or {}
        served = {queue['name'] for queues in answered.values() for queue in queues}
        missing = [queue for queue in QUEUES if queue not in served]
        if missing:
            return CheckFinding.failed(
                f'No worker is taking jobs from {", ".join(missing)}.',
                f'Start them: docker compose up -d {" ".join(QUEUES[queue] for queue in missing)}. '
                'Their logs say why one stopped.',
            )
        return CheckFinding.passed(f'Workers are taking jobs from {", ".join(QUEUES)}.')
