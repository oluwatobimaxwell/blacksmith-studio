"""`Spend` — who pays for a run, and under what heading.

The sandbox runs an agent that costs real money, and every run has to
land on somebody's bill. This is the pair of facts that decides where:
the scope the usage row is written against, and the heading it is
written under.

The project's organisation is the payer. The ledger derives it from
`project.organization`, so handing over the project is what routes the
debit — `user` is attribution, and on the unattended paths (a review
fired by a task moving to In Review) there is nobody to attribute it
to.

A `Spend` with no project bills nobody, which is the honest answer for
a caller that has no project rather than a hole in the accounting.
"""

from __future__ import annotations

from dataclasses import dataclass
from functools import partial
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.billing.exceptions import QuotaCheckResult
    from apps.projects.models import Project
    from apps.sprints.models import TaskRun
    from apps.users.models import CustomUser

__all__ = ['Spend']


@dataclass(frozen=True, slots=True)
class Spend:
    #: The headings sandbox work is billed under. Split by activity
    #: because a review reads a whole repository and a chat question
    #: reads a file, and one average over both describes neither.
    REVIEW = 'code_review'
    STUDY = 'codebase_study'
    QUESTION = 'codebase_question'
    REPLY = 'pr_reply'
    #: A plan reads a repository and then writes several thousand
    #: words. It is the most expensive thing here and averaging it
    #: into `STUDY` would hide that.
    PLAN = 'sprint_planning'
    #: One ticket from the checkout. Its own heading because it and a
    #: sprint pass should not average.
    TICKET = 'ticket_writing'
    #: A teammate writing a ticket. Its own heading because it is
    #: the longest and most expensive run here by some way — it reads
    #: a repository and then changes it — and averaging it into
    #: `REVIEW` would hide what the write path actually costs.
    IMPLEMENT = 'task_implementation'
    #: Describing a pushed change for its pull request. Reads a diff
    #: and writes a page, which is neither a review nor a write.
    PULL_REQUEST = 'pull_request_writing'
    #: The QA engineer writing a ticket's test cases. Reads a diff and
    #: writes a checklist: its own heading, like the pull request.
    QA = 'qa_planning'
    #: A view of the project's own interface, read from the checkout.
    #: Its own heading because it reads a frontend and then writes a
    #: document, which is neither a question nor a plan.
    DESIGN = 'codebase_design'

    scope: Any = None
    kind: str = ''

    @classmethod
    def on(
        cls,
        project: 'Project | None',
        *,
        user: 'CustomUser | None' = None,
        kind: str = '',
        run: 'TaskRun | None' = None,
    ) -> 'Spend':
        """`run` is the ticket's run the work is for: each usage row, once
        recorded and charged, is linked to it."""
        if project is None:
            return cls()
        from apps.ai.framework.models.usage_scope import UsageScope

        run_id = run.pk if run is not None else None
        scope = UsageScope(user=user, project=project, on_usage=cls.linking(run_id), task_run_id=run_id)
        return cls(scope=scope, kind=kind)

    @classmethod
    def linking(cls, run_id: Any) -> Any:
        """What links each usage row to the ticket run `run_id`, once recorded and charged: nothing without one."""
        return partial(cls._link, run_id) if run_id is not None else None

    @staticmethod
    def _link(run_id: Any, usage: Any) -> None:
        from apps.sprints.models import TaskRunUsage
        from apps.sprints.services.task_usage import UsageEvents

        _, created = TaskRunUsage.objects.get_or_create(usage=usage, defaults={'run_id': run_id})
        if created:
            UsageEvents.counted(run_id)

    def under(self, kind: str) -> 'Spend':
        """The same payer, billed under a different heading. A reply
        is not a review even though the reviewer runs it."""
        return Spend(scope=self.scope, kind=kind)

    @property
    def kwargs(self) -> dict[str, Any]:
        """Spread onto a `ClaudeCode` call. A meterless `Spend` passes
        no scope, which the client reads as an unbilled run, except in a
        sandbox, whose gate bills the sandbox's project either way."""
        return {'usage_scope': self.scope, 'usage_kind': self.kind}

    def afford(self) -> bool:
        """Whether the payer can cover a run at all, before one is
        started.

        A peek, not a reservation — the same `precheck` the chat turn
        makes, and for the same reason: refusing up front beats
        spending minutes of agent time on work that cannot be paid
        for. True when billing is off, or when there is nobody to
        bill."""
        return self.shortfall() is None

    def shortfall(self) -> 'QuotaCheckResult | None':
        """What the payer ran out of, or None when they can pay.
        The same check as `afford`, kept for whoever has to say which
        limit it was and how it moves."""
        if self.scope is None or self.scope.project is None:
            return None
        from apps.billing.exceptions import QuotaExceeded
        from apps.billing.services import AICreditMeterService

        try:
            AICreditMeterService().precheck(
                self.scope.user, 1, project=self.scope.project,
            )
        except QuotaExceeded as exc:
            return exc.result
        return None
