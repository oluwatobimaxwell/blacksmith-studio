"""Precedence: explicit override → @mention → LLM router → subject's
assigned-agent fallback. Returns `None` when every step fails."""

from __future__ import annotations

import logging
from typing import TYPE_CHECKING

from apps.ai.agent_registry import agent_registry
from apps.ai.models import LLMUsageKind
from apps.ai.services.agent_router import (
    AgentCandidate,
    AgentRouter,
    RoutingRequest,
    RoutingVia,
    parse_mentions,
)
from apps.ai.framework.models.usage_scope import UsageScope

if TYPE_CHECKING:
    from apps.comments.models import Comment
    from apps.comments.subjects import CommentSubject


logger = logging.getLogger(__name__)


class TargetPicker:
    def __init__(self, *, router: AgentRouter | None = None) -> None:
        self._router = router or AgentRouter(
            usage_kind=LLMUsageKind.TASK_ROUTER,
        )

    def pick(
        self,
        *,
        subject: 'CommentSubject',
        comment: 'Comment',
        override: str | None = None,
    ) -> str | None:
        if override:
            slug = self._pick_override(override, subject)
            if slug:
                return slug

        mentioned = self._pick_mentioned(comment, subject)
        if mentioned:
            return mentioned

        routed = self._pick_via_router(subject, comment)
        if routed:
            return routed

        return self._pick_assigned(subject)

    @staticmethod
    def _pick_override(slug: str, subject: 'CommentSubject') -> str | None:
        slug = (slug or '').strip()
        if not slug:
            return None
        if slug not in subject.mention_pool():
            logger.info(
                'target picker: override slug=%s rejected — not in mention pool',
                slug,
            )
            return None
        return slug

    @staticmethod
    def _pick_mentioned(
        comment: 'Comment', subject: 'CommentSubject',
    ) -> str | None:
        mentioned = parse_mentions(comment.body, subject.mention_pool())
        return mentioned[0] if mentioned else None

    def _pick_via_router(
        self, subject: 'CommentSubject', comment: 'Comment',
    ) -> str | None:
        candidates = self._candidates(subject.agent_candidates())
        if not candidates:
            return None
        decision = self._router.route(
            RoutingRequest(
                instruction=comment.body,
                context=subject.display_name(),
                candidates=candidates,
                parse_mentions=False,
                scope=UsageScope(
                    user=comment.author_user,
                    project=subject.project(),
                ),
            ),
        )
        if decision.slug and decision.via != RoutingVia.UNROUTABLE:
            return decision.slug
        return None

    @staticmethod
    def _pick_assigned(subject: 'CommentSubject') -> str | None:
        slug = (subject.assigned_agent_slug() or '').strip()
        return slug or None

    @staticmethod
    def _candidates(slugs: list[str]) -> list[AgentCandidate]:
        out: list[AgentCandidate] = []
        seen: set[str] = set()
        for slug in slugs:
            if slug in seen:
                continue
            agent_cls = agent_registry.find(slug)
            if agent_cls is None:
                continue
            seen.add(slug)
            out.append(AgentCandidate.from_persona(slug, agent_cls.persona))
        return out
