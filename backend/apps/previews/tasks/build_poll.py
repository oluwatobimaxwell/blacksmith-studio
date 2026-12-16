from __future__ import annotations

from celery import shared_task

from apps.previews.tasks.release_roll import roll_release

__all__ = ['poll_build']


@shared_task(name='previews.poll_build')
def poll_build(release_id: str) -> str:
    from apps.previews.services import ReleasePacing, ReleaseRunner, StepResult

    runner = ReleaseRunner.for_release_id(release_id)
    result = runner.poll() if runner else StepResult.DONE
    if result == StepResult.NEXT:
        roll_release.delay(release_id)
    elif result == StepResult.AGAIN:
        poll_build.apply_async(args=[release_id], countdown=ReleasePacing.POLL_SECONDS)
    return result
