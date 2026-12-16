"""`SessionKinds` — what each kind of chat with no ticket is: who answers by default, what it is called and where its
branch goes."""

from __future__ import annotations

from dataclasses import dataclass

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole
from apps.sprints.utils.enums import ProjectSessionKind

__all__ = ['SessionKind', 'SessionKinds']


@dataclass(frozen=True)
class SessionKind:
    #: The role of who answers a new chat.
    role: str
    #: What its commits and its thread are called after.
    title: str
    #: Its branch before its first push names one: `<prefix>/<the chat's id>`.
    branch_prefix: str
    #: Whether the person may give the chat to another teammate.
    can_change_teammate: bool

    @property
    def teammate(self) -> str:
        return agent_registry.slug_for_role(self.role)


class SessionKinds:
    _KINDS = {
        ProjectSessionKind.DEVOPS: SessionKind(
            role=AgentRole.DEVOPS, title='DevOps', branch_prefix='devops', can_change_teammate=False,
        ),
        ProjectSessionKind.CODE: SessionKind(
            role=AgentRole.TL, title='Code', branch_prefix='studio', can_change_teammate=True,
        ),
        ProjectSessionKind.DOCS: SessionKind(
            role=AgentRole.PM, title='Docs', branch_prefix='docs', can_change_teammate=True,
        ),
        ProjectSessionKind.SECURITY: SessionKind(
            role=AgentRole.SECURITY, title='Security', branch_prefix='security', can_change_teammate=False,
        ),
        ProjectSessionKind.AGENT: SessionKind(
            role=AgentRole.TL, title='Agent', branch_prefix='agent', can_change_teammate=True,
        ),
    }

    @classmethod
    def of(cls, kind: str) -> SessionKind:
        return cls._KINDS[ProjectSessionKind(kind)]
