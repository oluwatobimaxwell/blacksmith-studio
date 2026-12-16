from __future__ import annotations

import logging
from typing import TYPE_CHECKING, Any

from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.framework.models.usage_scope import UsageScope
from apps.ai.models import LLMUsageKind

from apps.comments.services.reply.prompt_builder import ReplyPromptBuilder

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent
    from apps.ai.framework.models.providers import LLMProvider
    from apps.ai.framework.tool import Tool

    from apps.comments.models import Comment
    from apps.comments.subjects import CommentSubject


logger = logging.getLogger(__name__)


MAX_TOOL_LOOPS = 6
MAX_TOKENS = 4096


class _NoReplyText(Exception):
    """Raised inside the metered turn so the credit charge is skipped
    when the LLM produced no usable text."""


class AgentReplyRunner:
    def __init__(
        self,
        *,
        prompt_builder: ReplyPromptBuilder | None = None,
        provider_override: 'LLMProvider | None' = None,
    ) -> None:
        self._prompt_builder = prompt_builder or ReplyPromptBuilder()
        self._provider_override = provider_override

    def run(
        self,
        *,
        agent: 'BaseAgent',
        subject: 'CommentSubject',
        triggering: 'Comment',
        history: list['Comment'],
    ) -> str:
        try:
            actor = triggering.author_user
            model = agent.model_for_user(actor)
            with model.metered_turn(
                user=actor,
                provider=self._provider_override,
                project=subject.project(),
            ) as provider:
                return self._run_turn(
                    provider=provider,
                    agent=agent,
                    subject=subject,
                    triggering=triggering,
                    history=history,
                )
        except _NoReplyText:
            return ''

    def _run_turn(
        self,
        *,
        provider,
        agent: 'BaseAgent',
        subject: 'CommentSubject',
        triggering: 'Comment',
        history: list['Comment'],
    ) -> str:
        tools = subject.tools_for(agent)
        tool_specs = [t.to_spec() for t in tools]
        tool_index = {t.name: t for t in tools}

        framework_ctx = AgentContext(
            user=triggering.author_user,
            project=subject.project(),
            conversation=None,
            run=None,
            channel=Channel.CHAT,
            agent_slug=agent.slug,
            # The thread here is the comments on the subject, not a
            # `Conversation`. Tools that read what was said need the
            # comment to find their way to it.
            comment=triggering,
        )
        system_prompt = self._prompt_builder.build_system_prompt(
            agent=agent, subject=subject, ctx=framework_ctx,
        )
        user_message = self._prompt_builder.build_user_message(
            history=history, triggering=triggering,
        )
        scope = UsageScope(
            user=triggering.author_user, project=subject.project(),
        )
        messages: list[dict[str, Any]] = [
            {'role': 'user', 'content': user_message},
        ]

        for _ in range(MAX_TOOL_LOOPS):
            try:
                response = provider.generate(
                    system=system_prompt,
                    messages=messages,
                    tools=tool_specs,
                    max_tokens=MAX_TOKENS,
                    usage_scope=scope,
                    usage_kind=LLMUsageKind.AGENT_TURN,
                )
            except Exception as exc:
                logger.exception(
                    'reply runner: provider call failed for comment=%s',
                    triggering.id,
                )
                raise _NoReplyText() from exc

            messages.append({
                'role': 'assistant',
                'content': response.content_blocks,
            })

            if response.stop_reason != 'tool_use':
                text = self._extract_text(response.content_blocks)
                if not text:
                    raise _NoReplyText()
                return text

            tool_results = self._dispatch_tools(
                response.content_blocks, tool_index, framework_ctx,
            )
            messages.append({'role': 'user', 'content': tool_results})

        logger.warning(
            'reply runner: tool loop budget exhausted for comment=%s',
            triggering.id,
        )
        raise _NoReplyText()

    @staticmethod
    def _extract_text(content_blocks: list[dict[str, Any]]) -> str:
        parts = [
            block.get('text', '') for block in content_blocks
            if block.get('type') == 'text'
        ]
        return '\n\n'.join(p for p in parts if p).strip()

    @staticmethod
    def _dispatch_tools(
        content_blocks: list[dict[str, Any]],
        tool_index: dict[str, 'Tool'],
        framework_ctx: AgentContext,
    ) -> list[dict[str, Any]]:
        results: list[dict[str, Any]] = []
        for block in content_blocks:
            if block.get('type') != 'tool_use':
                continue
            tool = tool_index.get(block.get('name', ''))
            if tool is None:
                results.append({
                    'type': 'tool_result',
                    'tool_use_id': block['id'],
                    'content': '{"error":"unknown tool"}',
                    'is_error': True,
                })
                continue
            try:
                output = tool.run(
                    framework_ctx, **(block.get('input') or {}),
                )
            except Exception as exc:
                logger.exception('reply runner: tool %s raised', tool.name)
                results.append({
                    'type': 'tool_result',
                    'tool_use_id': block['id'],
                    'content': f'{{"error":"{exc!s}"}}',
                    'is_error': True,
                })
                continue
            results.append({
                'type': 'tool_result',
                'tool_use_id': block['id'],
                'content': _stringify(output),
            })
        return results


def _stringify(value: Any) -> str:
    import json

    if isinstance(value, str):
        return value
    try:
        return json.dumps(value, default=str)
    except Exception:
        return str(value)
