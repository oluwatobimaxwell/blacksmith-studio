"""`SprintMembership` — who is on a sprint."""

from __future__ import annotations

from uuid import UUID

from django.db import transaction

from apps.sprints.models import (
    Sprint,
    SprintEventAction,
    SprintMember,
    SprintMemberRole,
)
from apps.sprints.services.actor import ActorContext
from apps.sprints.services.audit import record_event

__all__ = ['SprintMembership']


class SprintMembership:
    """Part of `SprintService`: who is on a sprint."""

    @transaction.atomic
    def add_member(
        self,
        *,
        actor: ActorContext,
        sprint: Sprint,
        user_id: UUID | None = None,
        agent_slug: str = '',
        role: str = SprintMemberRole.CONTRIBUTOR,
    ) -> SprintMember:
        return self._add_member_inner(
            sprint=sprint,
            actor=actor,
            user_id=user_id,
            agent_slug=agent_slug,
            role=role,
        )

    def _add_member_inner(
        self,
        *,
        sprint: Sprint,
        actor: ActorContext,
        user_id: UUID | None,
        agent_slug: str,
        role: str,
    ) -> SprintMember:
        member = SprintMember.objects.create(
            sprint=sprint,
            user_id=user_id,
            agent_slug=agent_slug,
            role=role,
        )
        record_event(
            sprint=sprint,
            action=SprintEventAction.MEMBER_ADDED,
            actor=actor,
            payload={
                'member_id': str(member.id),
                'user_id': str(user_id) if user_id else None,
                'agent_slug': agent_slug or None,
                'role': role,
            },
        )
        return member

    @transaction.atomic
    def remove_member(
        self, *, actor: ActorContext, member: SprintMember,
    ) -> None:
        sprint = member.sprint
        snapshot = {
            'member_id': str(member.id),
            'user_id': str(member.user_id) if member.user_id else None,
            'agent_slug': member.agent_slug or None,
            'role': member.role,
        }
        member.delete()
        record_event(
            sprint=sprint,
            action=SprintEventAction.MEMBER_REMOVED,
            actor=actor,
            payload=snapshot,
        )
