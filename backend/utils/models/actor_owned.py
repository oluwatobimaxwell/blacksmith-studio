"""`ActorOwnedModel` — abstract base that injects `<prefix>_user` +
`<prefix>_agent_slug` FK/CharField pair via a metaclass.

Subclass with `ACTOR_PREFIX = 'created_by'` and the metaclass adds
`created_by_user`, `created_by_agent_slug`, and a computed
`created_by` property returning a `TeamMate`. Keeps every actor-owned
table consistent without copy-pasting the same two field declarations.
"""

from __future__ import annotations

from typing import ClassVar

from django.conf import settings
from django.db import models
from django.db.models.base import ModelBase

from apps.ai.agent_slugs import AgentSlug

from utils.models.team_mate import TeamMate


def _make_actor_property(prefix: str) -> property:
    def _actor(self) -> TeamMate:
        return TeamMate(
            user=getattr(self, f'{prefix}_user', None),
            agent_slug=getattr(self, f'{prefix}_agent_slug', '') or '',
        )
    return property(_actor)


class ActorOwnedModelMeta(ModelBase):
    def __new__(mcs, name, bases, attrs, **kwargs):
        prefix = attrs.get('ACTOR_PREFIX')
        is_abstract = bool(getattr(attrs.get('Meta'), 'abstract', False))

        if prefix and not is_abstract:
            user_field_name = f'{prefix}_user'
            slug_field_name = f'{prefix}_agent_slug'
            related_name = attrs.get('ACTOR_USER_RELATED_NAME') or '+'

            if user_field_name not in attrs:
                attrs[user_field_name] = models.ForeignKey(
                    settings.AUTH_USER_MODEL,
                    on_delete=models.SET_NULL,
                    related_name=related_name,
                    null=True,
                    blank=True,
                )
            if slug_field_name not in attrs:
                attrs[slug_field_name] = models.CharField(
                    max_length=64,
                    choices=AgentSlug.choices,
                    blank=True,
                    default='',
                )
            if prefix not in attrs:
                attrs[prefix] = _make_actor_property(prefix)

        return super().__new__(mcs, name, bases, attrs, **kwargs)


class ActorOwnedModel(models.Model, metaclass=ActorOwnedModelMeta):
    ACTOR_PREFIX: ClassVar[str | None] = None
    ACTOR_USER_RELATED_NAME: ClassVar[str | None] = None

    class Meta:
        abstract = True
