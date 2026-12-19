"""`AgentRunner` — orchestrator for one user turn.

Persist the user message → enter `model.metered_turn(...)` →
    provider.generate(...) → assistant message (persisted)
    if not tool_use: stop
    dispatch tool_use blocks → tool_results (persisted as user)

The model owns metering: `metered_turn` prechecks on enter and
charges on normal exit (skipped on exception). The runner never
imports a meter helper — it just enters the context.

Everything below the loop level is delegated to a single-purpose
helper class (`TokenBudgetGuard`, `ToolDispatcher`, `HistorySerializer`,
`MessagePersister`, `RunLifecycle`, `UsageRecorder`, `ReplyTyping`,
`ReasoningPolicy`). The runner
itself stays thin so the loop reads top-to-bottom.

Instances are stateless across turns — `AgentService` builds a new
one each time a message arrives. State lives in the DB.
"""

from __future__ import annotations

from typing import Any, Callable, TYPE_CHECKING

from apps.ai.models import AgentRun, Conversation, Message
from apps.ai.framework.agent import BaseAgent
from apps.ai.framework.context import AgentContext
from apps.ai.framework.runner.context_budget import ContextBudget
from apps.ai.framework.runner.history_serializer import HistoryCompactor, HistorySerializer
from apps.ai.framework.runner.recorded_usage import RecordedUsage
from apps.ai.framework.runner.message_persistence import MessagePersister
from apps.ai.framework.runner.reasoning_policy import ReasoningPolicy
from apps.ai.framework.runner.reply_typing import ReplyTyping
from apps.ai.framework.runner.run_lifecycle import RunLifecycle
from apps.ai.framework.runner.token_budget import TokenBudgetExceeded, TokenBudgetGuard
from apps.ai.framework.runner.tool_cards import ToolCards
from apps.ai.framework.runner.tool_dispatcher import ToolDispatcher
from apps.ai.framework.runner.usage_recorder import UsageRecorder

if TYPE_CHECKING:
    from apps.ai.framework.models.base import AIModel
    from apps.ai.framework.models.providers.anthropic_files import AnthropicFileStore
    from apps.ai.framework.models.providers.base import LLMProvider
    from apps.ai.framework.models.usage import TokenLedger


class AgentRunner:
    #: Reading code takes several steps: a folder, a search, a few files.
    MAX_TOOL_LOOPS: int = 12
    #: The last step answers in words from what was found, rather than the turn ending with no reply.
    _ANSWER_NOW = {'type': 'none'}

    def __init__(
        self,
        agent: BaseAgent,
        ctx: AgentContext,
        *,
        ledger: 'TokenLedger | None' = None,
        provider: 'LLMProvider | None' = None,
    ) -> None:
        self._agent = agent
        self._ctx = ctx
        self._conversation: Conversation = ctx.conversation
        self._run: AgentRun = ctx.run

        if ledger is None:
            from apps.ai.framework.models.usage import TokenLedger
            ledger = TokenLedger()
        self._ledger = ledger
        # Injectable provider — production code leaves it None and
        # `metered_turn` builds one from the model. Tests pass a stub
        # so the metering path runs for real while LLM calls are
        # faked.
        self._provider_override = provider

        own = [
            tool
            for tool in agent.tools_for(
                ctx.channel,
                conversation_kind=(
                    ctx.conversation.kind if ctx.conversation else None
                ),
                project_mode=ctx.mode,
                can_direct=ctx.can_direct,
            )
            if tool.is_offered(ctx)
        ]
        taken = {tool.name for tool in own}
        self._dispatcher = ToolDispatcher(
            [*own, *(tool for tool in agent.turn_tools(ctx) if tool.name not in taken)],
            ctx,
        )
        self._serializer = HistorySerializer(self._conversation, self._run)
        self._persister = MessagePersister(self._conversation, self._run, ctx.user)
        self._cards = ToolCards()
        self._lifecycle = RunLifecycle(self._run)
        self._typing = ReplyTyping(self._conversation, self._run)
        self._reasoning = ReasoningPolicy(
            self._conversation, self._run, self._dispatcher.tools, ledger=self._ledger,
        )
        # One reading of the provider's own accounting, shared: a
        # fold invalidates it for the guard and the compactor together.
        recorded = RecordedUsage(self._conversation)
        self._budget = TokenBudgetGuard(
            self._run, self._conversation, recorded=recorded,
        )
        self._compactor = HistoryCompactor(
            self._conversation, self._run, ctx=ctx, recorded=recorded,
        )
        self._user_message: Message | None = None

    @property
    def last_user_message(self) -> Message | None:
        """The Message row created for this turn's user input. Set
        once `execute()` has appended the user message; useful for
        callers that want to attach side data (e.g. uploads)."""
        return self._user_message

    def execute(
        self,
        user_content_blocks: list[dict[str, Any]],
        *,
        after_user_message: 'Callable[[Message], None] | None' = None,
        existing_message: Message | None = None,
    ) -> Message:
        """Run one turn: persist the user message, optionally let the
        caller hook in (e.g. to attach uploads while the row is fresh),
        then loop until a final assistant turn is returned.

        `after_user_message` runs *before* the first provider call, so
        side data attached there is visible to the serializer on the
        same turn.

        `existing_message` retries a turn whose provider call failed
        after the message was already saved. `append_user` writes
        unconditionally, so re-sending would leave a duplicate in the
        thread; resuming from the saved row does not."""
        self._lifecycle.mark_running()
        try:
            model = self._agent.model_for_user(self._ctx.user)
            with model.metered_turn(
                user=self._ctx.user,
                ledger=self._ledger,
                provider=self._provider_override,
                project=self._ctx.project,
                organization=getattr(self._ctx.conversation, 'organization', None),
            ) as provider:
                self._user_message = existing_message or (
                    self._persister.append_user(user_content_blocks)
                )
                if after_user_message is not None:
                    after_user_message(self._user_message)
                final = self._loop(
                    provider,
                    media=_carries_media(model, provider),
                    files=provider.file_store(),
                    budget=ContextBudget(model),
                )
        except TokenBudgetExceeded as exc:
            self._lifecycle.mark_failed(str(exc))
            raise
        except Exception as exc:
            self._lifecycle.mark_failed(repr(exc))
            raise
        self._lifecycle.mark_idle()
        return final

    def _loop(
        self,
        provider: 'LLMProvider',
        *,
        media: bool,
        files: 'AnthropicFileStore | None',
        budget: ContextBudget,
    ) -> Message:
        system_prompt = self._agent.build_system_prompt(self._ctx)
        tool_specs = [t.to_spec() for t in self._dispatcher.tools]
        # What the conversation itself may occupy: the model's
        # window less the reply, the system prompt and the tools.
        overhead = budget.overhead_for(
            system=system_prompt, tools=tool_specs,
        )
        message_budget = budget.for_messages(overhead=overhead)
        usage = UsageRecorder(
            ledger=self._ledger,
            provider=provider,
            ctx=self._ctx,
            conversation=self._conversation,
            run=self._run,
        )

        reasoning = self._reasoning.for_turn(self._user_message)
        for step in range(self.MAX_TOOL_LOOPS):
            # Serialize before enforcing so the guard weighs the exact
            # request we're about to send, rather than inferring its
            # size from the last turn.
            messages = self._serializer.serialize(media=media, files=files)
            # Fold the oldest stretch away when the thread no longer
            # fits, then re-read what's left.
            if self._compactor.compact_if_needed(
                provider=provider,
                messages=messages,
                budget=message_budget,
                overhead=overhead,
                protect_from=self._user_message,
            ):
                messages = self._serializer.serialize(media=media, files=files)
            self._budget.enforce(
                provider=provider,
                system=system_prompt,
                messages=messages,
                tools=tool_specs,
                ceiling=budget.input_ceiling,
            )
            try:
                response = provider.generate(
                    system=system_prompt,
                    messages=messages,
                    tools=tool_specs,
                    cache_prefix=True,
                    on_text=self._typing.add,
                    reasoning=reasoning,
                    tool_choice=self._ANSWER_NOW if step == self.MAX_TOOL_LOOPS - 1 else None,
                )
                assistant_msg = self._persister.append_assistant(
                    response.content_blocks,
                    stop_reason=response.stop_reason,
                    input_tokens=response.input_tokens,
                    output_tokens=response.output_tokens,
                )
            finally:
                # After the save, so the reader has the message before
                # the words standing in for it are put away.
                self._typing.reset()
            self._lifecycle.roll_up_tokens(
                response.input_tokens, response.output_tokens,
            )
            usage.record(response, assistant_msg)
            # A server-side tool (web search) hit its per-turn cap and
            # paused. The paused assistant turn is now in history; re-send
            # (no client dispatch) and the provider resumes the search.
            if response.stop_reason == 'pause_turn':
                continue
            if response.stop_reason != 'tool_use':
                return assistant_msg
            # The persisted blocks, not the raw response: a canvas is
            # decided during the write — validated, stored or refused —
            # and dispatching the model's original blocks would have the
            # tool reach its own verdict, which can differ from the one
            # the reader's screen reflects.
            tool_results = self._dispatcher.dispatch(
                assistant_msg.content_blocks, message=assistant_msg,
            )
            self._persister.append_tool_results(tool_results)
            self._cards.stamp(assistant_msg, tool_results)

        raise RuntimeError(
            f'Agent exceeded MAX_TOOL_LOOPS={self.MAX_TOOL_LOOPS} without '
            f'returning a final answer.',
        )


def _carries_media(model: 'AIModel', provider: 'LLMProvider') -> bool:
    """Whether an image / document block is worth sending on this turn.

    Both halves have to hold: the model must be able to read media, and
    the provider's translation must actually forward it. A realtime-only
    model has no chat profile and reads nothing — sending media to a
    model that can't take it breaks the conversation for good, while
    withholding it only costs the model one attachment."""
    return bool(
        model.chat
        and model.chat.supports_vision
        and provider.carries_media_blocks
    )
