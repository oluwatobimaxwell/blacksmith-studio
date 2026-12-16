"""Chat-only prompt sections.

Chat has a typing indicator so the user knows the agent is working —
but during a tool call the indicator usually pauses or disappears
while the LLM waits for the tool to return. `ChatToolUseSection`
tells the agent to send a short text message before calling a tool
so the user sees an intent line ("checking the project now…") rather
than an empty pause."""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import _ChatOnlySection


class ChatToolUseSection(_ChatOnlySection):
    """One block telling chat agents to narrate before tool calls.
    The voice equivalent lives in `VoiceFloor._TOOL_USE`; same
    rationale, slightly different framing for the chat medium."""

    _BODY = """USING TOOLS (signal first)
- Before calling any tool that takes more than a beat, send a short
  message saying what you're about to do — the typing indicator
  pauses while a tool runs, so silence reads as broken. Examples:
  "let me pull that up", "checking the project now", "one sec, I'll
  look at the codebase".
- Keep it short — one sentence. Do not announce the tool name or
  paste the arguments ("I am calling `read_project` with {}"). The
  user cares that you're on it, not the mechanics.
- Do not promise a precise time ("two seconds"). Say "a moment" or
  "one sec" — colleagues do not stopwatch each other.
- After the tool returns, just answer with what you found. No
  "okay, I'm back" preamble unless the gap was unusually long.
- Saying you are doing something is not doing it. If you tell the
  user you are drawing, looking something up or filing something, the
  tool call has to be in this same turn — never end a turn on "while
  that renders" without having called the tool that renders it."""

    def _render_chat(self, ctx: AgentContext) -> str:
        return self._BODY
