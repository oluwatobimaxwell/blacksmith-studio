"""`TeamMate` — unified user-or-agent descriptor.

Used by `ActorOwnedModel` to expose `instance.actor` as a single value
regardless of whether the actor is a human user or an agent slug.

**Both can be set at once, and then the agent is who did it.** Every
mutation an agent makes through a tool records the user it is acting
for as well — the audit trail wants to know whose project it was — so
a row with a slug on it is an agent's work carried out on somebody's
behalf. Reading the user first is what had the activity feed telling
people they had created tickets the planner wrote overnight.

`is_user` and `is_agent` stay literal: they answer whether there is a
person on the row and whether there is an agent on it, which is what
their callers want. `kind`, `display_name` and `identifier` answer the
different question of who to name, and that is the agent.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.users.models import CustomUser


@dataclass(frozen=True)
class TeamMate:
    user: 'CustomUser | None' = None
    agent_slug: str = ''

    @property
    def kind(self) -> str:
        """Who did it. The agent first, because a slug beside a user
        means the agent acted and the user is who it acted for."""
        if self.agent_slug:
            return 'agent'
        if self.user is not None:
            return 'user'
        return 'system'

    @property
    def is_user(self) -> bool:
        return self.user is not None

    @property
    def is_agent(self) -> bool:
        return bool(self.agent_slug)

    @property
    def is_set(self) -> bool:
        return self.is_user or self.is_agent

    @property
    def identifier(self) -> str:
        if self.is_agent:
            return self.agent_slug
        return str(self.user.pk) if self.is_user else ''

    @property
    def display_name(self) -> str:
        if self.is_agent:
            return self.agent_slug
        if self.is_user:
            first = getattr(self.user, 'first_name', '') or ''
            last = getattr(self.user, 'last_name', '') or ''
            full = f'{first} {last}'.strip()
            return full or getattr(self.user, 'email', '') or 'Unknown'
        return 'System'

    @classmethod
    def from_actor_fields(cls, obj, prefix: str) -> 'TeamMate':
        return cls(
            user=getattr(obj, f'{prefix}_user', None),
            agent_slug=getattr(obj, f'{prefix}_agent_slug', '') or '',
        )

    def __bool__(self) -> bool:
        return self.is_set
