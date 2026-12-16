"""`run_tool_turn` — one focused LLM turn whose only output is its tool
calls.

Three services wanted the same shape and each wrote it out: the chat
session wrap-up, the post-call performance debrief, and the post-call
walkthrough close. Same metered turn, same `ToolDispatcher`, same
generate → `stop_reason == 'tool_use'` → dispatch → append loop, same
"log it and give up" on failure. Three copies of one contract, and the
newest had already drifted from the other two — it rebuilt the system
prompt inside the loop, re-running every query and network read behind
it once per pass.

What varies between them is the prompt, the tools, and what they make
of the result, and that stays at the call site. The loop does not vary,
so it lives here.

Returns a bool rather than the model's prose because every caller of
this shape discards it: a turn that produces words and no tool call has
done nothing, and saying so in the return type stops the next caller
wondering whether it should read them.
"""

from __future__ import annotations

import logging
from typing import Any

from apps.ai.framework.runner.tool_dispatcher import ToolDispatcher

__all__ = ['MAX_LOOPS', 'run_tool_turn']

logger = logging.getLogger('apps.ai.tool_turn')

#: Enough for a tool call, its result, and a second call the result
#: prompts. Past that the model is looping rather than working.
MAX_LOOPS = 3


def run_tool_turn(
    *,
    agent: Any,
    ctx: Any,
    messages: list[dict[str, Any]],
    tools: list[Any],
    user: Any,
    project: Any = None,
    organization: Any = None,
    ledger: Any = None,
    max_loops: int = MAX_LOOPS,
    label: str = 'tool turn',
) -> bool:
    """Run `agent` over `messages` with `tools` available.

    Returns True when the turn completed, False when the provider or a
    tool raised — never propagates. Every caller is a background job
    finishing something that has already happened, and raising there
    costs more than the turn it was trying to run. `organization` pays
    for a turn with no project, as a chat turn's conversation does.
    """
    if ledger is None:
        from apps.ai.framework.models.usage import TokenLedger
        ledger = TokenLedger()

    dispatcher = ToolDispatcher(tools, ctx)
    tool_specs = [tool.to_spec() for tool in tools]
    # Built once: it can carry a whole diff and every query behind it,
    # and it cannot change between loop turns.
    system_prompt = agent.build_system_prompt(ctx)

    try:
        model = agent.model_for_user(user)
        with model.metered_turn(
            user=user, ledger=ledger, project=project, organization=organization,
        ) as provider:
            for _ in range(max_loops):
                response = provider.generate(
                    system=system_prompt,
                    messages=messages,
                    tools=tool_specs,
                )
                if response.stop_reason != 'tool_use':
                    break
                results = dispatcher.dispatch(response.content_blocks)
                messages = list(messages) + [
                    {'role': 'assistant', 'content': response.content_blocks},
                    {'role': 'user', 'content': results},
                ]
    except Exception:
        logger.exception('%s failed', label)
        return False
    return True
