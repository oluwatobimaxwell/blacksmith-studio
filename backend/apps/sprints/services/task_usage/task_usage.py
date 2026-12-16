"""`TaskUsage` — the model calls made for a ticket's runs, added up."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime

from django.db.models import Count, Sum
from django.db.models.functions import Coalesce

from apps.sprints.models import Task, TaskRun

__all__ = ['TaskUsage', 'TaskUsageSummary', 'UsageTotals']


@dataclass(frozen=True)
class UsageTotals:
    """Tokens are counted as the provider billed them: `input_tokens` leaves out what was read from or written to its
    cache, which have columns of their own."""

    calls: int = 0
    input_tokens: int = 0
    cached_input_tokens: int = 0
    cache_creation_input_tokens: int = 0
    output_tokens: int = 0
    credits: int = 0

    @property
    def total_tokens(self) -> int:
        return self.input_tokens + self.cached_input_tokens + self.cache_creation_input_tokens + self.output_tokens

    def __add__(self, other: 'UsageTotals') -> 'UsageTotals':
        return UsageTotals(
            calls=self.calls + other.calls,
            input_tokens=self.input_tokens + other.input_tokens,
            cached_input_tokens=self.cached_input_tokens + other.cached_input_tokens,
            cache_creation_input_tokens=self.cache_creation_input_tokens + other.cache_creation_input_tokens,
            output_tokens=self.output_tokens + other.output_tokens,
            credits=self.credits + other.credits,
        )


@dataclass(frozen=True)
class RunUsage:
    run_id: str
    kind: str
    agent_slug: str
    state: str
    started_at: datetime | None
    ended_at: datetime | None
    totals: UsageTotals


@dataclass(frozen=True)
class TaskUsageSummary:
    total: UsageTotals
    #: Newest first, and only runs that made a model call.
    runs: list[RunUsage] = field(default_factory=list)


class TaskUsage:
    """Read from the usage rows each run's model calls left (`TaskRunUsage`), one query for the lot. A run still going
    counts what it has used so far."""

    def summary(self, task: 'Task | ProjectSession') -> TaskUsageSummary:
        """For a ticket, or a project session."""
        from apps.ai.models import LLMUsage

        from apps.sprints.utils.subject_ids import runs_of

        rows = (
            LLMUsage.objects.filter(task_run_usage__run__in=TaskRun.objects.filter(**runs_of(task)))
            .values('task_run_usage__run_id')
            .annotate(
                calls=Count('id'),
                input_tokens=Sum('input_tokens'),
                cached_input_tokens=Sum('cached_input_tokens'),
                cache_creation_input_tokens=Sum('cache_creation_input_tokens'),
                output_tokens=Sum('output_tokens'),
                credits=Coalesce(Sum('credits_charged'), 0),
            )
        )
        by_run = {
            row['task_run_usage__run_id']: UsageTotals(**{key: int(row[key] or 0) for key in UsageTotals.__dataclass_fields__})
            for row in rows
        }
        runs = TaskRun.objects.filter(pk__in=by_run).order_by('-created_at')
        per_run = [
            RunUsage(
                run_id=str(run.pk), kind=run.kind, agent_slug=run.agent_slug, state=run.state,
                started_at=run.started_at, ended_at=run.ended_at, totals=by_run[run.pk],
            )
            for run in runs
        ]
        total = sum((each.totals for each in per_run), UsageTotals())
        return TaskUsageSummary(total=total, runs=per_run)
