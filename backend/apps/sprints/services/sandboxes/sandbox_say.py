"""`SandboxSay` — who may free one of a project's sandboxes, and whether it can be freed now."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from apps.projects.access import ProjectAccess
from apps.sprints.models import TaskRun, TaskRunState

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sandboxes.models import Sandbox
    from apps.users.models import CustomUser

__all__ = ['SandboxSay']

NOT_YOURS = 'Only a project admin, or the person whose chat or ticket it runs, can free it.'


class SandboxSay:
    """One reader's say over sandboxes, in whichever of the workspace's projects they are. Someone who manages a
    sandbox's project may free it; anyone else only the one their own chat or ticket runs in. A sandbox doing work that is not a turn (a scan, a base build, an
    app being built) frees itself when that is done, so nobody frees it by hand."""

    def __init__(self, user: 'CustomUser') -> None:
        self._user = user
        #: Whether the reader manages each project, asked once a project.
        self._manages: dict[Any, bool] = {}

    def refusal(self, record: 'Sandbox', run: TaskRun | None) -> str:
        """Why `user` may not free it, or '' when they may: at once when nothing works in it, by stopping the turn
        when one does."""
        if not self._may_free(record):
            return NOT_YOURS
        lease = self.lease(record)
        if lease is not None and not self.is_turn(run):
            return f'It is {lease.get_kind_display().lower()}. It frees itself once that is done.'
        return ''

    @classmethod
    def is_busy(cls, record: 'Sandbox', run: TaskRun | None) -> bool:
        """Something works in it: work holding it, or a turn running on it, setting its sandbox up included."""
        return cls.lease(record) is not None or cls.is_turn(run)

    @staticmethod
    def is_turn(run: TaskRun | None) -> bool:
        return run is not None and run.state == TaskRunState.RUNNING

    @staticmethod
    def lease(record: 'Sandbox'):
        """The newest work holding it, from the `open_leases` its reader prefetched."""
        leases = getattr(record, 'open_leases', None)
        if leases is None:
            leases = list(record.operations.filter(ended_at__isnull=True).order_by('created_at'))
        return leases[-1] if leases else None

    def _may_free(self, record: 'Sandbox') -> bool:
        if self._manages_project(record.project):
            return True
        if record.session_id:
            return record.session.user_id == self._user.id
        if record.task_id:
            return record.task.assignee_user_id == self._user.id
        return False

    def _manages_project(self, project: 'Project') -> bool:
        if project.pk not in self._manages:
            self._manages[project.pk] = ProjectAccess.can_manage_project(self._user, project)
        return self._manages[project.pk]
