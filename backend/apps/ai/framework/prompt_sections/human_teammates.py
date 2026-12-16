"""Section that makes an agent aware of the *other humans* on a shared
project.

Every other section describes a single acting user (`THE PERSON YOU
ARE TALKING TO`) and the AI roster (`THE TEAM`). On a multi-member
project that leaves the agent blind to the teammate whose task it's
helping with, or who else is in a shared channel. This section names
them, carries their own training identity, and — critically — states
the privacy boundary, since meetings and DMs are per-person.

Renders only when the project has at least one active member besides
the acting user, so solo-project prompts are unchanged.
"""

from __future__ import annotations

from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.base import PromptSection, user_first_name
from apps.ai.framework.prompt_sections.human_teammates_by_mode import TEAMMATE_IDENTITY
from utils.choice_label import choice_label


class HumanTeammatesSection(PromptSection):
    def render(self, ctx: AgentContext) -> str:
        project = ctx.project
        if project is None:
            return ''
        from apps.projects.models import Archetype, ProjectMembership
        from apps.organizations.disciplines import Disciplines

        others = (
            ProjectMembership.objects.active()
            .filter(project=project)
            .exclude(user_id=ctx.user.pk)
            .select_related('user')
            .order_by('created_at')
        )
        lines: list[str] = []
        for membership in others:
            name = user_first_name(membership.user)
            role = 'owner' if membership.user_id == project.user_id else 'member'
            archetype = choice_label(Archetype, membership.archetype or project.archetype, blank='unset')
            focus = Disciplines.label_of(membership, project) or 'not set'
            # Somebody whose work is not the code is told so, so they are never handed a ticket to build.
            not_code = '' if Disciplines.builds(membership, project) else ' — not an engineer, never hand them code tickets'
            onboarding = (
                '' if membership.onboarding_completed_at
                else ' — still onboarding, may not be up to speed yet'
            )
            identity = TEAMMATE_IDENTITY.of(ctx.mode).format(archetype=archetype, focus=focus)
            lines.append(
                f'- {name} ({role}) — {identity}{not_code}. '
                f'user_id `{membership.user_id}`.{onboarding}'
            )
        if not lines:
            return ''

        return '\n'.join([
            'HUMAN TEAMMATES ON THIS PROJECT',
            f'This project is shared — you and {len(lines)} other '
            'teammate(s) work the same board, sprints, docs, and '
            'CHANNELS. What is shared vs private:',
            '- SHARED (everyone sees it): the board, sprints, tasks, '
            'documents, and every project channel (#general, #planning, '
            '…). In a channel you are speaking to the whole team, so '
            'address the group and assume any teammate may read it.',
            '- PRIVATE (one person only): 1:1 DMs, voice meetings, and '
            "each teammate's own development plan, level, and "
            'performance. Never repeat the contents of one '
            "person's DM, meeting, or growth record to another.",
            'The other people on this project:',
            *lines,
            'When work points at one of them — a task assignee, a '
            "teammate's PR or note — you know who they are and can "
            'refer to them by name. Pass their `user_id` when a tool '
            'needs to point at that teammate. The person you are '
            'talking to right now is described above; these are their '
            'teammates, not the person in this conversation.',
        ])
