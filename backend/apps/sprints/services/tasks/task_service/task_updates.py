"""`TaskUpdates` — changing a ticket's fields: its words, priority, due date, order, domains and GitHub links."""

from __future__ import annotations

from datetime import date
from typing import Any

from django.db import transaction

from apps.sprints.models import (
    SprintEventAction,
    SprintStatus,
    Task,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event
from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['TaskUpdates']


class TaskUpdates:
    """Part of `TaskService`: changing a ticket's fields: its words, priority, due date, order, domains and GitHub links."""

    @transaction.atomic
    def update_task(
        self,
        *,
        actor: ActorContext,
        task: Task,
        title: str | None = None,
        description: str | None = None,
        priority: str | None = None,
        due_date: date | None = None,
        clear_due_date: bool = False,
        github_branch: str | None = None,
        github_pr_number: int | None = None,
        github_pr_url: str | None = None,
        clear_github: bool = False,
        order: int | None = None,
        domain: str | None = None,
        secondary_domains: list[str] | None = None,
    ) -> Task:
        if task.sprint.status == SprintStatus.ARCHIVED:
            raise TaskMutationError('Cannot edit tasks on an archived sprint.')

        changes: dict[str, Any] = {}
        updates: list[str] = []
        if order is not None and order != task.order:
            changes['order'] = {'from': task.order, 'to': order}
            task.order = order
            updates.append('order')
        if title is not None and title != task.title:
            changes['title'] = {'from': task.title, 'to': title}
            task.title = title
            updates.append('title')
        if description is not None and description != task.description:
            changes['description'] = {'from': task.description, 'to': description}
            task.description = description
            updates.append('description')
        if priority is not None and priority != task.priority:
            changes['priority'] = {'from': task.priority, 'to': priority}
            task.priority = priority
            updates.append('priority')
        if domain is not None:
            new_domain = self._normalise_domain(domain)
            if new_domain != task.domain:
                changes['domain'] = {'from': task.domain, 'to': new_domain}
                task.domain = new_domain
                updates.append('domain')
        if secondary_domains is not None:
            new_secondary = self._normalise_secondary_domains(secondary_domains)
            existing_secondary = list(task.secondary_domains or [])
            if new_secondary != existing_secondary:
                changes['secondary_domains'] = {
                    'from': existing_secondary,
                    'to': new_secondary,
                }
                task.secondary_domains = new_secondary
                updates.append('secondary_domains')
        if clear_due_date:
            if task.due_date is not None:
                changes['due_date'] = {'from': task.due_date.isoformat(), 'to': None}
                task.due_date = None
                updates.append('due_date')
        elif due_date is not None and due_date != task.due_date:
            changes['due_date'] = {
                'from': task.due_date.isoformat() if task.due_date else None,
                'to': due_date.isoformat(),
            }
            task.due_date = due_date
            updates.append('due_date')

        # GitHub linkage — clear_github wins over any other GitHub args
        # so the caller can drop everything with a single flag.
        if clear_github:
            if task.github_branch or task.github_pr_number or task.github_pr_url:
                changes['github'] = {
                    'from': {
                        'branch': task.github_branch or None,
                        'pr_number': task.github_pr_number,
                        'pr_url': task.github_pr_url or None,
                    },
                    'to': None,
                }
                task.github_branch = ''
                task.github_pr_number = None
                task.github_pr_url = ''
                updates.extend(['github_branch', 'github_pr_number', 'github_pr_url'])
        else:
            gh_before = {
                'branch': task.github_branch or None,
                'pr_number': task.github_pr_number,
                'pr_url': task.github_pr_url or None,
            }
            gh_after = dict(gh_before)
            if github_branch is not None and github_branch != task.github_branch:
                task.github_branch = github_branch
                gh_after['branch'] = github_branch or None
                updates.append('github_branch')
            if github_pr_number is not None and github_pr_number != task.github_pr_number:
                task.github_pr_number = github_pr_number
                gh_after['pr_number'] = github_pr_number
                updates.append('github_pr_number')
            if github_pr_url is not None and github_pr_url != task.github_pr_url:
                task.github_pr_url = github_pr_url
                gh_after['pr_url'] = github_pr_url or None
                updates.append('github_pr_url')
                # Sync `github_pr_number` from the URL when the caller
                # didn't set a number explicitly. Downstream consumers
                # (reviewer preflight, active-reviews webhook matcher,
                # done-gate) key off `github_pr_number`, so a URL saved
                # without the derived number reads as "no PR linked".
                # That was the acute bug on the link-existing-PR flow.
                # Callers that pass both fields (like
                # `TaskPrService.create_pr`, which sets them from the
                # GitHub API response) skip this and their explicit
                # number wins. `pr_number_from_url` returns None for a
                # blank URL, which drops a stale number when the URL is
                # cleared — matches `clear_github`'s semantics.
                # Lazy import: `task_pr_service` imports `TaskService`
                # from this module, so a top-level import would cycle.
                if github_pr_number is None:
                    from apps.github.services.task_pr_service import (
                        pr_number_from_url,
                    )
                    derived = pr_number_from_url(github_pr_url)
                    if derived != task.github_pr_number:
                        task.github_pr_number = derived
                        gh_after['pr_number'] = derived
                        if 'github_pr_number' not in updates:
                            updates.append('github_pr_number')
            if gh_after != gh_before:
                changes['github'] = {'from': gh_before, 'to': gh_after}

        if not updates:
            return task

        task.save(update_fields=[*updates, 'updated_at'])
        record_event(
            sprint=task.sprint,
            task=task,
            action=SprintEventAction.TASK_UPDATED,
            actor=actor,
            payload=changes,
        )
        return task
