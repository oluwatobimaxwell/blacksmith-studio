from celery import shared_task

from apps.instance.services.checks.beat_heartbeat import BeatHeartbeat


@shared_task(name='instance.beat_heartbeat', ignore_result=True)
def beat_heartbeat() -> None:
    """Every minute, from the scheduler: the mark `BeatCheck` reads."""
    BeatHeartbeat.beat()
