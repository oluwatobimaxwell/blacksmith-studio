"""`ReleaseRunner` — one release from a commit to traffic, in three steps.

Each step is its own short task: start the build, read the build until
it ends, then put the result in front of traffic. Nothing holds a
worker for the length of an `npm install`.

A newer release makes this one stale at whatever step it has reached.
"""

from __future__ import annotations

import logging

from django.db import transaction
from django.utils import timezone

from apps.billing.plans import PreviewSizeSpec
from apps.projects.services import JobLog

from apps.previews.enums import PreviewState, ReleaseState
from apps.previews.release_signals import preview_went_live
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services.environments import PreviewPlan
from apps.previews.services.errors import PreviewHostBusy, PreviewHostError, SourceUnavailable
from apps.previews.services.host import PreviewHostClient
from apps.previews.services.messages import PreviewMessages
from apps.previews.services.preview_config import PreviewConfig
from apps.previews.services.source import PreviewSource
from apps.previews.services.releases.planned_release import PlannedRelease
from apps.previews.services.releases.release_planner import ReleasePlanner
from apps.previews.services.releases.step_result import StepResult

logger = logging.getLogger(__name__)

__all__ = ['JOB_KIND', 'ReleaseRunner']

#: The build console's name on the project's job log.
JOB_KIND = 'preview'


class ReleaseRunner:
    @classmethod
    def for_release_id(cls, release_id: str) -> 'ReleaseRunner | None':
        release = PreviewRelease.objects.select_related('environment__project').filter(pk=release_id).first()
        return cls(release) if release else None

    def __init__(
        self, release: PreviewRelease, *, host: PreviewHostClient | None = None,
        config: PreviewConfig | None = None,
    ) -> None:
        self._release = release
        self._environment: PreviewEnvironment = release.environment
        self._project = self._environment.project
        self._config = config or PreviewConfig.load()
        self._host = host or PreviewHostClient(self._config)
        self._planner = ReleasePlanner(host=self._host, config=self._config)
        self._log = JobLog(project_id=self._project.pk, kind=JOB_KIND)

    def start(self) -> str:
        if self._stale():
            return StepResult.DONE
        self._log.open()
        planned, failure = self._plan()
        if planned is None:
            return self._fail(failure)
        self._write(f'Deploying {self._release.commit_sha[:7]} from {self._release.branch or "the default branch"}')
        try:
            source_url = PreviewSource(self._project).link(self._release.commit_sha)
            self._host.build(
                self._environment.ref, release=self._release.ref, source_url=source_url,
                plan=planned.build, resources=self._resources(planned.size),
            )
        except SourceUnavailable as exc:
            return self._fail(str(exc))
        except PreviewHostBusy as exc:
            self._write(PreviewMessages.waiting(exc.reason))
            return StepResult.AGAIN
        except PreviewHostError as exc:
            logger.warning('previews: build of %s refused: %s', self._release.pk, exc.reason)
            return self._fail(PreviewMessages.HOST_DOWN)
        self._set(
            ReleaseState.BUILDING, started_at=timezone.now(),
            variables_digest=planned.variables_digest,
            services=[service.as_payload() for service in planned.build.services],
        )
        return StepResult.NEXT

    def poll(self) -> str:
        if self._stale():
            return StepResult.DONE
        try:
            status = self._host.build_status(self._environment.ref, self._release.ref, since=self._release.log_cursor)
        except PreviewHostError as exc:
            logger.warning('previews: build status of %s unreadable: %s', self._release.pk, exc.reason)
            return self._fail(PreviewMessages.HOST_DOWN)
        lines = status.get('lines') or []
        if lines:
            self._write(*lines, save=False)
            self._release.log_cursor = int(status.get('cursor') or self._release.log_cursor)
            self._release.save(update_fields=['log_cursor', 'build_log', 'updated_at'])
        state = status.get('state')
        if state == 'failed':
            return self._fail(PreviewMessages.BUILD_FAILED)
        if state == 'done':
            self._set(ReleaseState.STARTING)
            return StepResult.NEXT
        if self._timed_out():
            return self._fail(PreviewMessages.build_timed_out(self._config.build_timeout_seconds // 60))
        return StepResult.AGAIN

    def roll(self) -> str:
        if self._stale():
            return StepResult.DONE
        self._write('Starting the new release')
        try:
            self._host.release(
                self._environment.ref, release=self._release.ref,
                hostname=self._environment.hostname, services=self._release.services,
                resources=self._resources(PreviewPlan.for_project(self._project).size),
            )
        except PreviewHostError as exc:
            logger.warning('previews: release of %s did not start: %s', self._release.pk, exc.reason)
            self._write(*(exc.logs or '').splitlines())
            return self._fail(PreviewMessages.START_FAILED if exc.logs or exc.status else PreviewMessages.HOST_DOWN)
        self._go_live()
        return StepResult.DONE

    @staticmethod
    def _resources(size: PreviewSizeSpec | None) -> dict | None:
        return {'cpus': size.cpus, 'memory_mb': size.memory_mb} if size else None

    def _plan(self) -> tuple[PlannedRelease | None, str]:
        try:
            plan = self._planner.plan(self._environment)
        except PreviewHostError as exc:
            logger.warning('previews: environment %s not ready: %s', self._environment.pk, exc.reason)
            return None, PreviewMessages.HOST_DOWN
        return plan, '' if plan else PreviewMessages.NO_RECIPE

    def _go_live(self) -> None:
        now = timezone.now()
        with transaction.atomic():
            previous = self._environment.live_release_id
            if previous and previous != self._release.pk:
                PreviewRelease.objects.filter(pk=previous).update(state=ReleaseState.RETIRED)
            self._set(ReleaseState.LIVE, finished_at=now)
            self._environment.live_release = self._release
            self._environment.state = PreviewState.LIVE
            self._environment.last_deployed_at = now
            self._environment.slept_at = None
            self._environment.save(update_fields=['live_release', 'state', 'last_deployed_at', 'slept_at', 'updated_at'])
        self._write(f'Live at {self._environment.url}')
        self._log.finish(ok=True)
        preview_went_live.send(type(self), environment=self._environment)

    def _fail(self, message: str) -> str:
        self._release.append_log([message])
        self._set(ReleaseState.FAILED, error=message, finished_at=timezone.now(), build_log=self._release.build_log)
        if self._environment.live_release_id is None:
            self._environment.state = PreviewState.FAILED
            self._environment.save(update_fields=['state', 'updated_at'])
        self._log.finish(ok=False, reason=message)
        return StepResult.DONE

    def _stale(self) -> bool:
        self._release.refresh_from_db()
        if self._release.is_finished:
            return True
        newer = self._environment.releases.filter(created_at__gt=self._release.created_at).exists()
        if newer:
            self._set(ReleaseState.SUPERSEDED, finished_at=timezone.now())
        return newer

    def _timed_out(self) -> bool:
        started = self._release.started_at or self._release.created_at
        return (timezone.now() - started).total_seconds() > self._config.build_timeout_seconds

    def _write(self, *lines: str, save: bool = True) -> None:
        """To the live console and to the release's kept log."""
        for line in lines:
            self._log.write(line)
        self._release.append_log(list(lines))
        if save and lines:
            self._release.save(update_fields=['build_log', 'updated_at'])

    def _set(self, state: str, **fields) -> None:
        self._release.state = state
        for name, value in fields.items():
            setattr(self._release, name, value)
        self._release.save(update_fields=['state', *fields, 'updated_at'])
