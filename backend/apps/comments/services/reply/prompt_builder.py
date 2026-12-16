from __future__ import annotations

from typing import TYPE_CHECKING

import humanize

from apps.ai.framework.prompt_sections import AgentStanceSection, CurrentTimeSection, WorkspaceContextSection
from utils.models import TeamMate

if TYPE_CHECKING:
    from apps.ai.framework.agent import BaseAgent
    from apps.ai.framework.context import AgentContext

    from apps.comments.models import Comment
    from apps.comments.subjects import CommentSubject


class ReplyPromptBuilder:
    def build_system_prompt(
        self,
        *,
        agent: 'BaseAgent',
        subject: 'CommentSubject',
        ctx: 'AgentContext',
    ) -> str:
        """Deliberately not `agent.build_system_prompt`: that renders
        the whole chat catalogue, and a comment reply wants the persona,
        the ticket, the workspace, the stance and the clock, nothing else."""
        parts = [
            agent.persona.to_header(),
            subject.context_brief(),
            WorkspaceContextSection().render(ctx),
            AgentStanceSection().render(ctx),
            CurrentTimeSection().render(ctx),
            self._footer(),
        ]
        return '\n\n'.join(p for p in parts if p)

    def build_user_message(
        self,
        *,
        history: list['Comment'],
        triggering: 'Comment',
    ) -> str:
        rendered_history = self._render_history(
            history, now=triggering.created_at,
        )
        rendered_triggering = self._render_triggering(triggering)
        return '\n\n'.join(
            p for p in (rendered_history, rendered_triggering) if p
        )

    @staticmethod
    def _footer() -> str:
        return (
            'How to respond:\n'
            '- Reply as a normal comment on the thread, in first person.\n'
            '- Address what the user just said. Stay short and concrete.\n'
            "- Use the read tools when you need fresh state — don't guess.\n"
            '- No greeting, no sign-off, no headers.'
        )

    def _render_history(self, history: list['Comment'], *, now) -> str:
        """Each line carries how long before the new comment it was
        posted, so a thread that went quiet for a fortnight reads as
        one, not as a conversation still in flight."""
        if not history:
            return ''
        lines = ['Recent thread (oldest → newest, with how long ago each was posted):']
        for c in history:
            lines.append(
                f'[{self._author_label(c)}, '
                f'{humanize.naturaltime(c.created_at, when=now)}]: {c.body}',
            )
        return '\n'.join(lines)

    def _render_triggering(self, comment: 'Comment') -> str:
        return f'New comment from {self._author_label(comment)}:\n{comment.body}'

    @staticmethod
    def _author_label(comment: 'Comment') -> str:
        mate = TeamMate.from_actor_fields(comment, prefix='author')
        return mate.display_name if mate.is_set else 'System'
