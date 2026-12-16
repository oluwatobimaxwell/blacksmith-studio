"""`DeveloperActivitySummarizer` — the EM writes one developer's daily
standup from their day of activity.

The EM (Adaeze) is the author of these updates: the same agent that
used to capture the standup live in the sprint retro now writes it from
ingested activity on a schedule. We run the EM's real system prompt and
model (via `model_for_user`) so the summary carries the EM's voice and
project context — the established pattern for an EM-authored background
artifact (see `MemberArcService`).

The call runs against the developer's own credits via `try_generate`,
so an org that has exhausted its wallet silently yields `None` and the
nightly sweep moves on — a background job must never hard-fail on a
billing state.
"""

from __future__ import annotations

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole
from apps.ai.framework.agent import BaseAgent
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.models import LLMUsageKind

from apps.standups.services.activity_collector import DeveloperActivity
from apps.standups.services.summary.prompt_builder import SummaryPromptBuilder
from apps.standups.services.summary.response_parser import SummaryResponseParser
from apps.standups.services.summary.result import SummaryDraft

_MAX_TOKENS = 512


class DeveloperActivitySummarizer:
    def __init__(
        self,
        *,
        prompt_builder: SummaryPromptBuilder | None = None,
        response_parser: SummaryResponseParser | None = None,
    ) -> None:
        self._prompt_builder = prompt_builder or SummaryPromptBuilder()
        self._response_parser = response_parser or SummaryResponseParser()
        self._last_model_id = ''

    def summarize(self, activity: DeveloperActivity) -> SummaryDraft | None:
        """Returns the parsed draft, or `None` when the developer's org is out
        of credits."""
        agent = self._author()()
        project = activity.project
        model = agent.model_for_user(activity.user)
        self._last_model_id = model.id
        response = model.try_generate(
            user=activity.user,
            system=agent.build_system_prompt(self._context(agent, activity)),
            messages=[{
                'role': 'user',
                'content': self._prompt_builder.user_message(activity),
            }],
            tools=[],
            max_tokens=_MAX_TOKENS,
            project=project,
            usage_scope=UsageScope(
                user=activity.user,
                project=project,
                organization=project.organization,
            ),
            usage_kind=LLMUsageKind.ACTIVITY_SUMMARY,
        )
        if response is None:
            return None
        return self._response_parser.parse(response)

    @property
    def agent_slug(self) -> str:
        return self._author().slug

    @property
    def model_id(self) -> str:
        return self._last_model_id

    @staticmethod
    def _author() -> type[BaseAgent]:
        return agent_registry.for_role(AgentRole.EM)

    @staticmethod
    def _context(agent, activity: DeveloperActivity):
        from apps.ai.framework.channel import Channel
        from apps.ai.framework.context import AgentContext

        return AgentContext(
            user=activity.user,
            project=activity.project,
            channel=Channel.CHAT,
            agent_slug=agent.slug,
        )
