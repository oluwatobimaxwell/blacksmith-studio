from __future__ import annotations

from celery import shared_task

from apps.previews.tasks.build_poll import poll_build

__all__ = ['start_release']


@shared_task(name='previews.start_release')
def start_release(release_id: str) -> str:
    from apps.previews.services import ReleasePacing, ReleaseRunner, StepResult

    runner = ReleaseRunner.for_release_id(release_id)
    result = runner.start() if runner else StepResult.DONE
    if result == StepResult.NEXT:
        poll_build.apply_async(args=[release_id], countdown=ReleasePacing.POLL_SECONDS)
    elif result == StepResult.AGAIN:
        start_release.apply_async(args=[release_id], countdown=ReleasePacing.BUSY_SECONDS)
    return result
