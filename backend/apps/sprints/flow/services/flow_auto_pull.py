"""`FlowAutoPull` — a Flow board's stages filled on their own: each stage's queue let in once it has room
(`StageQueue`), on every Flow project; then Build from Specs on a project that pulls into Build, and Plan from Backlog
on one whose Plan is automatic (`PULLS`)."""

from __future__ import annotations

import logging

from django.db import transaction
from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.flow.services.pulls import PULLS
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task

logger = logging.getLogger(__name__)


class FlowAutoPull:
    """While a stage has room, the next ticket for it (each stage's own pull, `PULLS`) is moved in as a person would
    move it. A pull that starts new work spends AI credit, so the project switches it on itself; a held-up move only
    carries out what a check or an approval already decided.

    A pull is asked for after any recorded change to a ticket and after the settings change (`wake`); a periodic job
    asks for every project that pulls (`wake_all`), so a wake lost on the way is made up within minutes."""

    #: Pulls one run makes into a stage, and tickets it tries, at most: a board is never emptied into a stage by a
    #: mistake in the limits, and a run never spins on tickets another pull took first.
    MOST = 10

    @classmethod
    def after_change(cls, project: Project) -> None:
        """Once the change being written commits, ask for a pull. Robust: a broker that cannot take the job never
        stops the change's other after-commit work."""
        transaction.on_commit(lambda: cls.wake(project), robust=True)

    @classmethod
    def wake(cls, project: Project) -> None:
        """Ask for a pull now, if the project pulls on its own. Never raises: the periodic job makes up a lost one."""
        from apps.sprints.tasks import flow_auto_pull

        try:
            # Every Flow project: a full stage holds up moves on any of them.
            if FlowMode.applies(project):
                flow_auto_pull.delay(str(project.pk))
        except Exception:
            logger.warning('flow: could not ask for an auto pull on %s', project.pk, exc_info=True)

    @classmethod
    def wake_all(cls) -> int:
        """Ask for a pull on every Flow project. Returns how many were asked."""
        projects = list(Project.objects.filter(FlowMode.projects()))
        for project in projects:
            cls.wake(project)
        return len(projects)

    def run(self, project: Project) -> int:
        """Fill each stage the project fills on its own. Returns how many tickets were pulled."""
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        if not FlowMode.applies(project):
            return 0
        settings = FlowSettingsService.of(project)
        return self._admit_waiting(project) + sum(self._fill(project, pull) for pull in PULLS if pull.applies(settings))

    @staticmethod
    def _admit_waiting(project: Project) -> int:
        """Each stage lets in the tickets waiting in its queue while it has room, work further on first, so room opened
        is taken by work owed it before more is started behind it."""
        from apps.sprints.flow.lifecycle.stages.stage_registry import StageRegistry
        from apps.sprints.flow.services.flow_stages import FlowStages
        from apps.sprints.flow.services.stage_queue import StageQueue

        waiting = StageQueue.stages_waiting(project)
        stages = (StageRegistry.of(status) for status in reversed(FlowStages.ORDER) if status in waiting)
        return sum(stage.queue(project).admit() for stage in stages if stage is not None)

    def _fill(self, project: Project, pull: BasePull) -> int:
        """Pull until the stage is full, nothing is ready, or `MOST` tries. A ticket refused for itself (its owner out
        of credit, say) is passed over for the rest of the run, so it never holds up the tickets after it."""
        from apps.sprints.flow.services.flow_limits import FlowLimits
        from apps.sprints.flow.services.no_room import NoRoom
        from apps.sprints.services.exceptions import TaskMutationError

        # A full stage is read once, not found ticket by ticket under the board's lock.
        urgent_only = FlowLimits(project).is_full(pull.target)
        pulled, passed_over = 0, set()
        for _ in range(self.MOST):
            task = pull.next(project, passing_over=passed_over, urgent_only=urgent_only)
            if task is None:
                break
            try:
                pulled += self._pull(project, pull, task)
            except NoRoom as refused:
                if refused.FILLS_STAGE:
                    break
                logger.info('flow: auto pull passed over %s: %s', task.code, refused)
                passed_over.add(task.pk)
            except TaskMutationError as exc:
                logger.info('flow: auto pull passed over %s: %s', task.code, exc)
                passed_over.add(task.pk)
        return pulled

    @staticmethod
    def _pull(project: Project, pull: BasePull, task: Task) -> bool:
        """Move `task` in, once the board, the settings and the ticket are locked and still say it should be: still
        switched on, still Flow, and the ticket still one the pull picks. A change made while this waited for the lock
        (switched off, blocked, moved, its owner gone) is seen here, and nothing is started."""
        with transaction.atomic():
            FlowEntry.lock(task)
            settings = FlowSettings.objects.select_for_update().filter(project=project).first()
            project.refresh_from_db(fields=['delivery_mode'])
            if not pull.applies(settings or FlowSettings(project=project)) or not FlowMode.applies(project):
                return False
            if not pull.takes(task):
                return False
            pull.take(task)
        return True
