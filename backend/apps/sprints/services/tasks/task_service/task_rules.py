"""`TaskRules` — whether a ticket may be worked, and its domains as every write path checks them."""

from __future__ import annotations

from apps.sprints.models import (
    Task,
    TaskDomain,
)
from apps.sprints.services.exceptions import TaskMutationError

__all__ = ['TaskRules']


class TaskRules:
    """Part of `TaskService`: whether a ticket may be worked, and its domains as every write path checks them."""

    LOCKED = 'This task is locked. It opens once the work before it is done.'

    @classmethod
    def require_open(cls, task: Task) -> None:
        """A locked blueprint task cannot be started, branched or opened as a PR."""
        if task.is_locked:
            raise TaskMutationError(cls.LOCKED)

    @staticmethod
    def _normalise_domain(domain: str | None) -> str:
        """Lower-cases and validates against `TaskDomain.values`.
        Empty / None falls back to `GENERIC` — the planner is
        encouraged (via the tool schema) to pick a real domain, but
        we don't refuse a draft just because the planner skipped it."""
        slug = (domain or '').strip().lower() or TaskDomain.GENERIC
        if slug not in TaskDomain.values:
            raise TaskMutationError(
                f'Unknown task domain {domain!r}. Allowed: '
                f'{sorted(TaskDomain.values)}.',
            )
        return slug

    @classmethod
    def _normalise_secondary_domains(
        cls, raw: list[str] | tuple[str, ...] | None,
    ) -> list[str]:
        """Validates each entry, deduplicates, drops the primary if
        callers passed it redundantly. Returns a plain list for
        JSONField storage."""
        if not raw:
            return []
        seen: list[str] = []
        for value in raw:
            slug = (value or '').strip().lower()
            if not slug:
                continue
            if slug not in TaskDomain.values:
                raise TaskMutationError(
                    f'Unknown secondary domain {value!r}. Allowed: '
                    f'{sorted(TaskDomain.values)}.',
                )
            if slug not in seen:
                seen.append(slug)
        return seen
