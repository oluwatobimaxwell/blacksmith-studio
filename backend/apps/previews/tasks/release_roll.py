from __future__ import annotations

from celery import shared_task

__all__ = ['roll_release']


@shared_task(name='previews.roll_release')
def roll_release(release_id: str) -> str:
    from apps.previews.services import ReleaseRunner, StepResult

    runner = ReleaseRunner.for_release_id(release_id)
    return runner.roll() if runner else StepResult.DONE
