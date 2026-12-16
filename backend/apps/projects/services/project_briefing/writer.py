"""`BriefingWriter` — the EM writes a project's briefing from its facts, on the reader's credits."""

from __future__ import annotations

from dataclasses import dataclass
from typing import TYPE_CHECKING, Any

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.models import LLMUsageKind

from apps.projects.services.project_briefing.facts import BriefingFacts
from apps.projects.services.project_briefing.prompt import BriefingPrompt

if TYPE_CHECKING:
    from apps.projects.models import Project

__all__ = ['BriefingDraft', 'BriefingWriter']

_MAX_TOKENS = 300


@dataclass(frozen=True)
class BriefingDraft:
    body: str
    model_id: str
    agent_slug: str


class BriefingWriter:
    """The EM's real system prompt and model, so the briefing carries her voice and the project's context. Out of
    credits, it writes nothing and says so with `None`: a briefing is never worth a failed page."""

    def __init__(self, prompt: BriefingPrompt | None = None) -> None:
        self._prompt = prompt or BriefingPrompt()

    def write(self, *, project: 'Project', user: Any, facts: BriefingFacts) -> BriefingDraft | None:
        agent = agent_registry.for_role(AgentRole.EM)()
        model = agent.model_for_user(user)
        response = model.try_generate(
            user=user,
            system=agent.build_system_prompt(self._context(agent, project, user)),
            messages=[{'role': 'user', 'content': self._prompt.message(facts)}],
            tools=[],
            max_tokens=_MAX_TOKENS,
            project=project,
            usage_scope=UsageScope(user=user, project=project, organization=project.organization),
            usage_kind=LLMUsageKind.PROJECT_BRIEFING,
        )
        body = self._text(response)
        return BriefingDraft(body=body, model_id=model.id, agent_slug=agent.slug) if body else None

    @staticmethod
    def _text(response: Any) -> str:
        """The response's text blocks as one paragraph, whitespace folded."""
        if response is None:
            return ''
        parts = [
            block.get('text', '') for block in response.content_blocks
            if isinstance(block, dict) and block.get('type') == 'text'
        ]
        return ' '.join(' '.join(parts).split())

    @staticmethod
    def _context(agent, project: 'Project', user: Any):
        from apps.ai.framework.channel import Channel
        from apps.ai.framework.context import AgentContext

        return AgentContext(user=user, project=project, channel=Channel.CHAT, agent_slug=agent.slug)
