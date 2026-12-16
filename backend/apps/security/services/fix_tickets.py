"""`FixTickets` — a ticket in the project's sprint for what one fix clears."""

from __future__ import annotations

from typing import Any

from django.db import transaction

from apps.sprints.models import Sprint, TaskDomain, TaskPriority

from apps.security.enums import FindingStatus, Severity
from apps.security.exceptions import FixTicketRefused
from apps.security.models import SecurityFinding
from apps.security.services.fix_ticket_text import FixTicketText
from apps.security.services.security_events import SecurityEvents

__all__ = ['FixTickets']

#: The ticket's priority from the worst finding it clears.
PRIORITY = {Severity.CRITICAL: TaskPriority.HIGH, Severity.HIGH: TaskPriority.HIGH, Severity.MEDIUM: TaskPriority.MEDIUM, Severity.LOW: TaskPriority.LOW}


class FixTickets:
    """Into the sprint the reader picks, the backlog when they pick none. Every finding the ticket clears is linked to
    it, so the security page shows the ticket and a second one is not written for them."""

    @transaction.atomic
    def create(self, project: Any, finding_ids: list, *, user: Any, sprint: Sprint | None = None):
        from apps.sprints.services import ActorContext, TaskService

        findings = list(SecurityFinding.objects.select_for_update().filter(project=project, pk__in=finding_ids, status=FindingStatus.OPEN))
        if not findings:
            raise FixTicketRefused('These issues are no longer open.')
        if any(finding.fix_task_id for finding in findings):
            raise FixTicketRefused('These issues already have a fix ticket.')
        if sprint is None:
            from apps.sprints.services import ProjectBacklog

            sprint = ProjectBacklog().for_project(project)
        if not sprint.takes_new_tasks:
            raise FixTicketRefused('A fix ticket goes into the backlog, or a sprint that is running or still to come.')
        text = FixTicketText(findings)
        worst = min((finding.severity for finding in findings), key=Severity.rank)
        task = TaskService().create_task(
            actor=ActorContext(user=user), sprint=sprint, title=text.title, description=text.description, priority=PRIORITY[worst],
            domain=TaskDomain.SECURITY,
        )
        SecurityFinding.objects.filter(pk__in=[finding.pk for finding in findings]).update(fix_task=task)
        transaction.on_commit(lambda: SecurityEvents.findings_changed(project.pk))
        return task
