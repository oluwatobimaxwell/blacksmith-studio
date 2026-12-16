"""Section that pins agents to a channel's stated topic."""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection


class ChannelTopicSection(PromptSection):
    """Pin agents to the channel's topic so the conversation stays
    on-task. Renders only when this conversation is a channel with a
    non-empty topic — silent otherwise."""

    def render(self, ctx: AgentContext) -> str:
        # Lazy import — models pulls in framework via prompts in
        # several agents, so resolving at call time avoids a cycle.
        from apps.ai.models import ConversationKind

        convo = ctx.conversation
        if convo is None:
            return ''
        if convo.kind != ConversationKind.CHANNEL:
            return ''
        topic = (convo.topic or '').strip()
        if not topic:
            return ''
        title = (convo.title or '').strip() or 'this channel'
        lines = [
            'THIS CHANNEL',
            f'- Name: #{title}.',
            f'- Topic: {topic}.',
            '- This is a SHARED team channel — every project member '
            'can read it. Speak to the group, not only the last '
            'person who typed.',
        ]
        people = self._human_participants(convo)
        if people:
            lines.append(f'- People here: {people}.')
        lines += [
            '- Stay focused on this topic. If the conversation drifts, '
            'acknowledge briefly and steer it back.',
            '- If a question is genuinely off-topic, point the user '
            "at a more appropriate channel or DM instead of taking "
            'the detour here.',
        ]
        return '\n'.join(lines)

    @staticmethod
    def _human_participants(conversation) -> str:
        from apps.ai.framework.prompt_sections.base import user_first_name

        parts = (
            conversation.participants
            .filter(user__isnull=False)
            .select_related('user')
        )
        return ', '.join(user_first_name(p.user) for p in parts)
