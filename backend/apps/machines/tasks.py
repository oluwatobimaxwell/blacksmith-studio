from celery import shared_task

__all__ = ['check_machine_reach', 'forget_machine_dns', 'point_machine_dns', 'prune_machine_samples', 'sweep_machines']


@shared_task(name='machines.sweep')
def sweep_machines() -> int:
    """Offline, the machines online on paper that have not been heard from, and what they serve told so."""
    from apps.deployments.services import RuntimeEvents

    from apps.machines.services import MachinePresence

    swept = MachinePresence.sweep()
    RuntimeEvents.swept(swept)
    return len(swept)


@shared_task(name='machines.check_reach', soft_time_limit=30, time_limit=40)
def check_machine_reach(machine_id: str) -> dict:
    """Whether the machine answers on the ports previews are served on."""
    from apps.machines.models import Machine
    from apps.machines.services import MachineReach

    machine = Machine.objects.filter(pk=machine_id).first()
    return MachineReach().check(machine) if machine is not None else {}


@shared_task(name='machines.point_dns', autoretry_for=(Exception,), retry_backoff=30, max_retries=5)
def point_machine_dns(machine_id: str) -> None:
    """Its addresses pointed where it is now."""
    from apps.machines.models import Machine
    from apps.machines.services import MachineDns

    machine = Machine.objects.filter(pk=machine_id).first()
    if machine is not None:
        MachineDns().point(machine)


@shared_task(name='machines.forget_dns', autoretry_for=(Exception,), retry_backoff=30, max_retries=5)
def forget_machine_dns(record_id: str) -> None:
    """The record of a machine that was removed."""
    from apps.machines.services import MachineDns

    MachineDns().forget(record_id)


@shared_task(name='machines.prune_samples')
def prune_machine_samples() -> int:
    """The machines' readings past a week, gone."""
    from apps.machines.services import MachineSamples

    return MachineSamples.prune()
