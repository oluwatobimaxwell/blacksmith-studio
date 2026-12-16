"""`SprintPlanning` — planning a sprint, or one ticket, from the checkout."""

from __future__ import annotations

from services.developer.github.manager import RepoUnavailable
from services.developer.github.repository import GitError
from services.developer.planning import (
    AskAnchor,
    BriefAnchor,
    CompetencyAnchor,
    ExistingTicket,
    FeatureAnchor,
    PlanConfig,
    PlanPass,
    ProposalAnchor,
    ProposalPass,
    SprintPlanner,
    SprintProposer,
    Team,
)
from services.developer.planning.prompts import Anchor
from services.developer.spend import Spend
from services.developer.work.context import WorkContext

__all__ = ['SprintPlanning']


class SprintPlanning:
    def __init__(self, work: WorkContext) -> None:
        self._work = work

    def from_brief(
        self,
        *,
        brief: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        feature: str = '',
        on_phase=None,
    ) -> PlanPass:
        """Plan the sprint an agreed brief describes. `feature` says what the
        brief is for, when it was written against a catalogue feature."""
        return self._planned(BriefAnchor(brief, feature=feature), ticket_rules, team, existing, on_phase)

    def from_feature(
        self,
        *,
        feature: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        on_phase=None,
    ) -> PlanPass:
        """Plan from a picked feature with no brief written yet. The brief is
        one of the things this run produces."""
        return self._planned(FeatureAnchor(feature), ticket_rules, team, existing, on_phase)

    def from_competency(
        self,
        *,
        competency: str,
        ticket_rules: str,
        team: Team | None = None,
        existing: tuple[ExistingTicket, ...] = (),
        standing: str = '',
        on_phase=None,
    ) -> PlanPass:
        """Plan with nothing agreed, brief included. The competency keeps it
        planning what the apprentice needs, not what the codebase needs."""
        return self._planned(
            CompetencyAnchor(competency, standing=standing), ticket_rules, team, existing, on_phase,
        )

    def one_ticket(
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
        """One ticket for something somebody asked for, beside the tickets
        already on the sprint. The result's single task is `outcome.plan.tasks[0]`."""
        return self._planned(
            AskAnchor(ask, brief=brief, context=context), ticket_rules, team, existing, on_phase,
            config=PlanConfig.one_ticket(), kind=Spend.TICKET,
        )

    def propose(self, *, intent: str, sections: tuple[str, ...] = (), team: Team | None = None) -> ProposalPass:
        """What the next sprint is, before anybody writes a ticket: a name, a
        goal and the brief, written by something that has read the code.
        No dates: the window is arithmetic the app already does."""
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return ProposalPass.busy()
            try:
                checkout.ensure_ready()
            except RepoUnavailable as exc:
                return ProposalPass.refused(str(exc))
            except GitError as exc:
                return ProposalPass.refused(checkout.refusal(exc))
            return SprintProposer(cwd=checkout.path, spend=self._work.spend(Spend.PLAN)).run(
                anchor=ProposalAnchor(intent=intent, sections=sections), team=team,
            )

    def _planned(
        self,
        anchor: Anchor,
        ticket_rules: str,
        team: Team | None,
        existing: tuple[ExistingTicket, ...],
        on_phase=None,
        config: PlanConfig | None = None,
        kind: str = Spend.PLAN,
    ) -> PlanPass:
        """The entry points, sharing one run. The anchor carries what differs
        between them, so nothing below branches on which was called."""
        checkout = self._work.checkout
        with checkout.exclusive() as won:
            if not won:
                return PlanPass.busy()
            try:
                checkout.ensure_ready()
            except RepoUnavailable as exc:
                return PlanPass.refused(str(exc))
            except GitError as exc:
                return PlanPass.refused(checkout.refusal(exc))
            return SprintPlanner(
                cwd=checkout.path,
                ticket_rules=ticket_rules,
                spend=self._work.spend(kind),
                config=config,
                on_phase=on_phase,
            ).run(anchor=anchor, team=team, existing=existing)
