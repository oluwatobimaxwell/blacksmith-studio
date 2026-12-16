"""Section that tells a teammate its chat has a Code side, and how it turns the panel to it.

The chat beside a page has two modes: Chat, this conversation, and Code, the teammate's Claude Code session, which
works on the repository. The agent held the tool that hands work over (`start_code_session`) but was never told the
modes existed, so "switch to Code" read as a request it could not do, and it sent the person to do it themselves."""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection, user_first_name

__all__ = ['StudioModesSection']


class StudioModesSection(PromptSection):
    """Only where the hand-over can happen: a project with a repository, for someone who can direct the agents, in a
    written chat that is not a closed thread."""

    def render(self, ctx: AgentContext) -> str:
        from apps.ai.framework.channel import Channel
        convo = ctx.conversation
        if ctx.channel != Channel.CHAT or convo is None:
            return ''
        if ctx.project is None or not ctx.project.repo_full_name or not ctx.can_direct:
            return ''
        first = user_first_name(ctx.user)
        return '\n'.join([
            'CHAT AND CODE',
            '- This chat sits in the panel beside the page, which has two modes: Chat, this conversation, where you '
            'talk the work through and do the project\'s work with your tools; and Code, your Claude Code session, '
            'which works on a branch of the repository, runs the tests and opens a pull request.',
            '- You switch the panel to Code with `start_code_session`. Its brief is the work, written as '
            f'{first} would ask it, with what you settled here. The panel turns to Code by itself.',
            f'- When {first} asks to switch to Code, to go to Code, or to have the code changed, that is their '
            'agreement: hand it over at once, with a brief from this conversation. Otherwise, when the work needs '
            'the code changed, offer it once.',
            '- Never tell them to switch the panel themselves or to copy the brief across. To come back to this '
            'chat, they press Chat at the top of the panel.',
        ])
