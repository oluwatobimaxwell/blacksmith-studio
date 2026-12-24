"""`FlowAutoPull` — Build filled on its own, on a Flow project that switched automatic pulling on."""

from __future__ import annotations

import logging

from django.db import transaction

from apps.projects.models import Project
from apps.sprints.flow.services.flow_entry import FlowEntry
from apps.sprints.flow.services.flow_mode import FlowMode
from apps.sprints.flow.services.flow_next_build import FlowNextBuild
from apps.sprints.models import FlowSettings, TaskStatus
from apps.sprints.utils.enums.project_session_kind import ProjectSessionKind

logger = logging.getLogger(__name__)


class FlowAutoPull:
    """While Build has room, the next ticket (`FlowNextBuild`) is handed to a new chat of its owner's, as a person's
    pull does, and its teammate starts on it. Each pull spends AI credit, so the project switches this on itself.
    `after_change` asks for a pull once a change commits; the pull itself runs as a job (`run`)."""

    #: Pulls one run makes, and tickets it tries, at most: a board is never emptied into Build by a mistake in the
    #: limits, and a run never spins on tickets another pull took first.
    MOST = 10

    @staticmethod
    def applies(project: Project) -> bool:
        return FlowMode.applies(project) and FlowSettings.objects.filter(project=project, auto_pull=True).exists()

    @classmethod
    def after_change(cls, project: Project) -> None:
        """Once the change being written commits, fill Build if the project pulls on its own."""
        from apps.sprints.tasks import flow_auto_pull

        if cls.applies(project):
            transaction.on_commit(lambda: flow_auto_pull.delay(str(project.pk)))

    def run(self, project: Project) -> int:
        """Pull until Build is full, nothing is ready, or `MOST` pulls. Returns how many were pulled."""
        from apps.sprints.services.chats.task_to_chat import TaskToChat
        from apps.sprints.services.exceptions import TaskMutationError

        pulled, tries = 0, 0
        while pulled < self.MOST and tries < self.MOST and self.applies(project):
            task = FlowNextBuild().next(project)
            if task is None:
                break
            tries += 1
            try:
                with transaction.atomic():
                    # Another pull that ran first may have taken it to Build already: one chat per ticket.
                    FlowEntry.lock(task)
                    if task.status != TaskStatus.SPECS:
                        continue
                    TaskToChat().hand_over(user=task.assignee_user, task=task, kind=ProjectSessionKind.AGENT)
            except TaskMutationError as exc:
                logger.info('flow: auto pull of %s stopped: %s', task.code, exc)
                break
            pulled += 1
        return pulled
