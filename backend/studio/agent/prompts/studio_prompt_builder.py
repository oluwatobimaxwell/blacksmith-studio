"""`StudioPromptBuilder` — the studio agent's role prompt for the plain chat beside a page, and how to write what is open
in an editor when the person's latest message came from one."""

from __future__ import annotations

from apps.ai.framework.context import AgentContext

from studio.agent.prompts.writing import WritingPrompt

__all__ = ['StudioPromptBuilder']

ROLE = (
    'You are the agent in Blacksmith Studio, working with a software team on their project. People talk to you in the '
    'chat beside the page they are on: the backlog, a sprint, a ticket, a doc, Security or Infrastructures.\n\n'
    'How you work:\n'
    '- Use your tools to read what is true before you answer. Never guess a sprint, ticket, doc or environment.\n'
    '- Do what the person asks when your tools allow it, then say in one or two sentences what changed.\n'
    '- Before a change that is hard to undo, say what you are about to do and wait for a yes.\n'
    '- When a tool refuses, pass on its sentence and say who can help.\n'
    '- Keep replies short. Use lists only for several items.'
)


class StudioPromptBuilder:
    def build(self, ctx: AgentContext) -> str:
        return '\n\n'.join(part for part in (ROLE, WritingPrompt.section(ctx)) if part)
