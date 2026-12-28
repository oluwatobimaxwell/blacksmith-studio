"""`FlowAutoPull` — a Flow board's stages filled on their own: Build from Specs on a project that pulls into Build, and
Plan from Backlog on one whose Plan is automatic."""

from __future__ import annotations

import logging

from django.db import transaction
from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.flow.services.pulls import PULLING, PULLS
from apps.sprints.flow.services.pulls.base_pull import BasePull
from apps.sprints.models import FlowSettings, Task

logger = logging.getLogger(__name__)


class FlowAutoPull:
    """While a stage has room, the next ticket for it (each stage's own pull, `PULLS`) is moved in as a person would
    move it. Each pull spends AI credit, so the project switches this on itself.

    A pull is asked for after any recorded change to a ticket and after the settings change (`wake`); a periodic job
    asks for every project that pulls (`wake_all`), so a wake lost on the way is made up within minutes."""

    #: Pulls one run makes into a stage, and tickets it tries, at most: a board is never emptied into a stage by a
    #: mistake in the limits, and a run never spins on tickets another pull took first.
    MOST = 10

    @staticmethod
    def applies(project: Project) -> bool:
        return FlowMode.applies(project) and FlowSettings.objects.filter(PULLING, project=project).exists()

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
            if cls.applies(project):
                flow_auto_pull.delay(str(project.pk))
        except Exception:
            logger.warning('flow: could not ask for an auto pull on %s', project.pk, exc_info=True)

    @classmethod
    def wake_all(cls) -> int:
        """Ask for a pull on every Flow project that pulls on its own. Returns how many were asked."""
        projects = Project.objects.filter(pk__in=FlowSettings.objects.filter(PULLING).values('project_id'))
        asked = 0
        for project in projects:
            if FlowMode.applies(project):
                cls.wake(project)
                asked += 1
        return asked

    def run(self, project: Project) -> int:
        """Fill each stage the project fills on its own. Returns how many tickets were pulled."""
        from apps.sprints.flow.services.flow_settings_service import FlowSettingsService

        if not FlowMode.applies(project):
            return 0
        settings = FlowSettingsService.of(project)
        return sum(self._fill(project, pull) for pull in PULLS if pull.applies(settings))

    def _fill(self, project: Project, pull: BasePull) -> int:
        """Pull until the stage is full, nothing is ready, or `MOST` tries. A ticket refused for itself (its owner out
        of credit, say) is passed over for the rest of the run, so it never holds up the tickets after it."""
        from apps.sprints.flow.services.stage_full import StageFull
        from apps.sprints.services.exceptions import TaskMutationError

        pulled, passed_over = 0, set()
        for _ in range(self.MOST):
            task = pull.next(project, passing_over=passed_over)
            if task is None:
                break
            try:
                pulled += self._pull(project, pull, task)
            except StageFull:
                break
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
            if settings is None or not pull.applies(settings) or not FlowMode.applies(project):
                return False
            if not pull.takes(task):
                return False
            pull.take(task)
        return True
