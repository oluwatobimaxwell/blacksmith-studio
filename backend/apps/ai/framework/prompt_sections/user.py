from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection, user_first_name


class UserContextSection(PromptSection):
    def render(self, ctx: AgentContext) -> str:
        first = user_first_name(ctx.user)
        return '\n'.join([
            'THE PERSON YOU ARE TALKING TO',
            f'- Name: {first}.',
            f'- User ID: `{ctx.user.id}`. When a tool needs a person '
            '(assign a task, filter "my tasks"), pass what the user '
            'actually named: `"me"` for THIS person, or a teammate\'s '
            'name/email for someone else. The backend resolves the '
            'reference and checks they are on the project — if they are '
            'not on it (e.g. only in the org), it tells you; relay that '
            'rather than forcing an assignment or guessing an id.',
            '- Address them by name when it lands naturally; do not '
            'overuse it.',
        ])
