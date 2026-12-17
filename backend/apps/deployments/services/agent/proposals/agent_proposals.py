"""`AgentProposals` — changes the agent asks to make, kept waiting as one card in the chat until someone who may make
every one of them confirms; then made in order, stopping at the first that cannot be."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.projects.models import Project
from utils.uuid_text import UuidText

from apps.deployments.enums import ProposalState
from apps.deployments.errors import DeployRefused, ProposalRefused
from apps.deployments.models import AgentProposal
from apps.deployments.services.agent.proposals.proposal_changes import ProposalChanges
from apps.deployments.services.agent.proposals.proposal_events import ProposalEvents

__all__ = ['AgentProposals']

#: How long a proposal waits for an answer; past it, it is never made.
ANSWER_WITHIN = timedelta(minutes=15)
MOST_CHANGES = 20
NOT_YOURS = 'You may not make every change here, so none was made. Ask someone who manages the project.'


class AgentProposals:
    def propose(
        self, *, project: Project, chat: dict[str, Any], run: Any, actor: Any, branch: str, title: str, why: str,
        changes: list[Any],
    ) -> AgentProposal:
        """Waiting for an answer, each change checked and put in words now. One the chat asked before and is still
        waiting on is let go: the agent has moved on from it."""
        if actor is None:
            raise ProposalRefused('This chat acts for no one, so it cannot propose changes.')
        if not isinstance(changes, list) or not changes:
            raise ProposalRefused('Give the changes, as `changes`.')
        if len(changes) > MOST_CHANGES:
            raise ProposalRefused(f'Propose at most {MOST_CHANGES} changes at once.')
        prepared = []
        for each in changes:
            if not isinstance(each, dict):
                raise ProposalRefused('Each change is an object with its `kind`.')
            change = ProposalChanges.of(str(each.get('kind') or ''))
            try:
                made = change.prepared(project, branch, each)
            except DeployRefused as refused:
                raise ProposalRefused(refused.said) from refused
            if not change.may_make(actor, project, made):
                raise ProposalRefused(f'{made["summary"]}: the developer may not make this change, so it cannot be proposed for them.')
            prepared.append(made)
        self._move(AgentProposal.objects.filter(**chat), ProposalState.WAITING, state=ProposalState.EXPIRED)
        proposal = AgentProposal.objects.create(
            project=project, run=run, requested_by=actor, title=(title.strip() or prepared[0]['summary'])[:200],
            why=why.strip()[:2000], changes=prepared, **chat,
        )
        ProposalEvents.publish(proposal)
        return proposal

    def confirm(self, proposal: AgentProposal, user: Any) -> AgentProposal:
        """Every change checked for `user` first, so none is made unless all may be."""
        project = proposal.project
        if not all(ProposalChanges.of(each['kind']).may_make(user, project, each) for each in proposal.changes):
            raise ProposalRefused(NOT_YOURS)
        with transaction.atomic():
            locked = AgentProposal.objects.select_for_update().get(pk=proposal.pk)
            if locked.state != ProposalState.WAITING:
                raise ProposalRefused('This was already answered.')
            locked.state, locked.decided_by, locked.decided_at = ProposalState.APPLIED, user, timezone.now()
            locked.save(update_fields=['state', 'decided_by', 'decided_at', 'updated_at'])
        done, deployment, state = [], None, ProposalState.APPLIED
        for each in proposal.changes:
            try:
                text, started = ProposalChanges.of(each['kind']).make(project, user, each)
            except DeployRefused as refused:
                done.append(f'{each["summary"]}: not done. {refused.said}')
                state = ProposalState.FAILED
                break
            done.append(text)
            deployment = started or deployment
        AgentProposal.objects.filter(pk=proposal.pk).update(state=state, result='\n'.join(done), deployment=deployment, updated_at=timezone.now())
        proposal.refresh_from_db()
        ProposalEvents.publish(proposal)
        return proposal

    def decline(self, proposal: AgentProposal, user: Any) -> AgentProposal:
        moved = self._move(
            AgentProposal.objects.filter(pk=proposal.pk), ProposalState.WAITING,
            state=ProposalState.DECLINED, decided_by=user, decided_at=timezone.now(),
        )
        proposal.refresh_from_db()
        if not moved:
            raise ProposalRefused('This was already answered.')
        return proposal

    @classmethod
    def settle(cls, chat: dict[str, Any]) -> None:
        """A chat's proposals nobody answered in time expired; every chat's with `{}`."""
        cls._move(
            AgentProposal.objects.filter(created_at__lt=timezone.now() - ANSWER_WITHIN, **chat), ProposalState.WAITING,
            state=ProposalState.EXPIRED,
        )

    @staticmethod
    def of_chat(chat: dict[str, Any]):
        return AgentProposal.objects.filter(**chat).order_by('-created_at')

    @staticmethod
    def find(chat: dict[str, Any], proposal_id: str) -> AgentProposal | None:
        if not UuidText.is_valid(proposal_id):
            return None
        return AgentProposal.objects.filter(pk=proposal_id, **chat).select_related('project', 'deployment').defer('deployment__log').first()

    @staticmethod
    def _move(proposals, from_state: str, **fields: Any) -> int:
        ids = list(proposals.filter(state=from_state).values_list('pk', flat=True))
        if not ids:
            return 0
        moved = AgentProposal.objects.filter(pk__in=ids, state=from_state).update(updated_at=timezone.now(), **fields)
        ProposalEvents.changed(ids)
        return moved
