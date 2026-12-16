"""`ProjectSandboxDev` — a developer working in a project's sandbox.

It is the one thing here that behaves like a person on the team: it has a
checkout it keeps current, it reads the codebase, it writes and reviews
tickets, and it tidies up after itself. Each of those is a part in `work/`;
this class only says which part does what.

Constructed for a person or for nobody. `user` is who this developer is
working on behalf of: given one, every GitHub call resolves that person's
credential first, so the work is authorised as them and shows up as them.
Given none, it works unattended under the App install.
"""

from __future__ import annotations

from pathlib import Path
from typing import TYPE_CHECKING, Any, Callable, Iterator, Sequence

from services.developer.planning import ExistingTicket, PlanPass, ProposalPass, Team
from services.developer.spend import Spend
from services.developer.work import (
    Implementation,
    ProjectCheckout,
    Questions,
    Reviews,
    SprintPlanning,
    WorkContext,
)

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.sprints.models import Task, TaskRun
    from apps.users.models import CustomUser

    from services.developer.review.findings import FindingsResponse
    from services.developer.review.publisher import Review
    from services.developer.review.result import ReviewPass

__all__ = ['ProjectSandboxDev']


class ProjectSandboxDev:
    ROOT = ProjectCheckout.ROOT

    def __init__(
        self, project: 'Project', *, user: 'CustomUser | None' = None, run: 'TaskRun | None' = None,
    ) -> None:
        """`run` is the ticket's run the work is for, which its usage is linked to."""
        work = WorkContext(project, user=user, run=run)
        self._checkout = work.checkout
        self._reviews = Reviews(work)
        self._implementation = Implementation(work)
        self._planning = SprintPlanning(work)
        self._questions = Questions(work)

    # ── the checkout ───────────────────────────────────────────────

    @classmethod
    def checkout_for(cls, project_id: object) -> Path:
        return ProjectCheckout.checkout_for(project_id)

    @classmethod
    def discard(cls, project_id: object) -> bool:
        return ProjectCheckout.discard(project_id)

    @property
    def path(self) -> Path:
        return self._checkout.path

    @property
    def exists(self) -> bool:
        return self._checkout.exists

    def ensure_ready(self) -> Path:
        return self._checkout.ensure_ready()

    def sync(self) -> str:
        return self._checkout.sync()

    def head_branch(self) -> str:
        return self._checkout.head_branch()

    def cleanup(self) -> bool:
        return self._checkout.cleanup()

    # ── reviewing ──────────────────────────────────────────────────

    def review(
        self,
        task: 'Task',
        *,
        persona: str = '',
        on_start: Callable[[], None] | None = None,
        ground: Any = None,
        on_event: Callable[[dict], None] | None = None,
    ) -> 'ReviewPass':
        return self._reviews.review(task, persona=persona, on_start=on_start, ground=ground, on_event=on_event)

    def publish_review(
        self, task: 'Task', outcome: 'ReviewPass', *, persona: str = '', ground: Any = None,
    ) -> 'Review | None':
        return self._reviews.publish(task, outcome, persona=persona, ground=ground)

    def publish_found_review(
        self, task: 'Task', findings: 'FindingsResponse', *, persona: str = '',
    ) -> 'Review | None':
        return self._reviews.publish_found(task, findings, persona=persona)

    def reply(self, task: 'Task', *, persona: str = '') -> str | None:
        return self._reviews.reply(task, persona=persona)

    # ── working a ticket ───────────────────────────────────────────

    def watch_implementation(
        self,
        task: 'Task',
        *,
        author: str = 'A teammate',
        runner: Any = None,
        prompt: str | None = None,
        inbox: Any = None,
        run_id: str = '',
        pushed_before: bool = False,
    ) -> Iterator[dict[str, Any]]:
        return self._implementation.watch(
            task, author=author, runner=runner, prompt=prompt, inbox=inbox, run_id=run_id,
            pushed_before=pushed_before,
        )

    # ── planning ───────────────────────────────────────────────────

    def plan_from_brief(
        self,
        *,
        brief: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        feature: str = '',
        on_phase=None,
    ) -> PlanPass:
        return self._planning.from_brief(
            brief=brief, ticket_rules=ticket_rules, team=team, existing=existing, feature=feature,
            on_phase=on_phase,
        )

    def plan_from_feature(
        self,
        *,
        feature: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        on_phase=None,
    ) -> PlanPass:
        return self._planning.from_feature(
            feature=feature, ticket_rules=ticket_rules, team=team, existing=existing, on_phase=on_phase,
        )

    def propose_sprint(
        self,
        *,
        competency: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        standing: str = '',
        on_phase=None,
    ) -> PlanPass:
        return self._planning.from_competency(
            competency=competency, ticket_rules=ticket_rules, team=team, existing=existing,
            standing=standing, on_phase=on_phase,
        )

    def write_ticket(
        self,
        *,
        ask: str,
        ticket_rules: str,
        brief: str = '',
        context: str = '',
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        on_phase=None,
    ) -> PlanPass:
        return self._planning.one_ticket(
            ask=ask, ticket_rules=ticket_rules, brief=brief, context=context, team=team,
            existing=existing, on_phase=on_phase,
        )

    def propose_brief(self, *, intent: str, sections: tuple[str, ...] = (), team: Team | None = None) -> ProposalPass:
        return self._planning.propose(intent=intent, sections=sections, team=team)

    # ── questions ──────────────────────────────────────────────────

    def ask(self, prompt: str) -> str | None:
        return self._questions.ask(prompt)

    def find(self, what: str) -> str | None:
        return self._questions.find(what)

    def watch_find(self, what: str) -> Iterator[dict[str, Any]]:
        return self._questions.watch_find(what)

    def watch(
        self, prompt: str, *, schema: dict[str, Any] | None = None, kind: str = Spend.QUESTION,
    ) -> Iterator[dict[str, Any]]:
        return self._questions.watch(prompt, schema=schema, kind=kind)
