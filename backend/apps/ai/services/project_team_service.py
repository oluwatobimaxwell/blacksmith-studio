"""`ProjectTeamService` — the unified team roster for a project.

Returns one flat list where AI agents and human members share the same
`Teammate` shape (a `kind` discriminator plus kind-specific fields), so
a single roster surface can render both without branching on separate
endpoints. Humans come first (the current user, then the rest by join
order); the AI agents follow in registry order.

The agent half reuses `AgentSerializer` so per-project DM state
(`has_unread`, `latest_message`) and sub-team metadata stay in one
place. The human half wraps the project's active memberships.
"""

from __future__ import annotations

from typing import Any

from apps.projects.models import ProjectMembership
from apps.organizations.disciplines import Disciplines
from apps.users.serializers._utils import user_display_name, user_initials

# Synthetic sub-team so humans group ahead of the AI sub-teams (which
# start at order 1) on any surface that renders the roster grouped.
_PEOPLE_TEAM = {
    'id': 'people',
    'label': 'Teammates',
    'short_label': 'People',
    'description': 'The people building alongside you on this project.',
    'order': 0,
}


class ProjectTeamService:
    def list_teammates(self, *, request: Any, project: Any) -> list[dict]:
        """Every teammate on `project` — humans then AI agents — as
        uniform `Teammate` dicts ready to serialize."""
        return self._humans(request=request, project=project) + self._agents(
            request=request, project=project,
        )

    # ── humans ──────────────────────────────────────────────────────

    def _humans(self, *, request: Any, project: Any) -> list[dict]:
        memberships = (
            ProjectMembership.objects.active()
            .filter(project=project)
            .select_related('user')
            .order_by('created_at')
        )
        caller_id = getattr(request.user, 'id', None)
        rows = [
            self._human_row(
                m, request=request, project=project, caller_id=caller_id,
            )
            for m in memberships
        ]
        # The caller reads first — it's their own row.
        rows.sort(key=lambda r: not r['is_you'])
        return rows

    def _human_row(self, membership, *, request, project, caller_id) -> dict:
        user = membership.user
        is_owner = user.id == project.user_id
        latest_message, has_unread = self._human_dm_state(
            request=request, project=project, other_user=user,
        )
        return {
            'kind': 'human',
            'id': f'human:{user.id}',
            'name': user_display_name(user),
            'role': _human_role(membership, project, is_owner=is_owner),
            'pronouns': '',
            'email': user.email or '',
            'phone': '',
            'avatar_url': user.avatar_url,
            'initials': user_initials(user),
            'team': _PEOPLE_TEAM,
            'is_owner': is_owner,
            'is_you': user.id == caller_id,
            'slug': None,
            'intro': '',
            'has_unread': has_unread,
            'latest_message': latest_message,
            'user_id': user.id,
            'archetype': membership.archetype or '',
            'specialization': membership.specialization or '',
            'level': membership.level,
            'joined_at': membership.created_at,
            'onboarding_completed_at': membership.onboarding_completed_at,
            'role_key': '',
            'duties': [],
        }

    @staticmethod
    def _human_dm_state(*, request, project, other_user):
        """The caller's DM preview + unread flag for `other_user` on this
        project. Returns `(latest_message_dict_or_None, has_unread)`. No
        DM (or your own row) → `(None, False)`."""
        from apps.ai.models import Conversation, ConversationKind
        from apps.ai.serializers import MessageSerializer

        caller = request.user
        caller_id = getattr(caller, 'id', None)
        if caller_id is None or other_user.id == caller_id:
            return None, False
        convo = (
            Conversation.objects
            .filter(
                kind=ConversationKind.ONE_TO_ONE,
                project=project,
                participants__user=caller,
            )
            .filter(participants__user=other_user)
            .order_by('-created_at')
            .first()
        )
        if convo is None:
            return None, False
        message = convo.messages.order_by('-created_at').first()
        latest = (
            MessageSerializer(message, context={'request': request}).data
            if message is not None else None
        )
        last_read = (
            convo.participants.filter(user=caller)
            .values_list('last_read_at', flat=True)
            .first()
        )
        has_unread = convo.last_message_at is not None and (
            last_read is None or convo.last_message_at > last_read
        )
        return latest, has_unread

    # ── agents ──────────────────────────────────────────────────────

    def _agents(self, *, request: Any, project: Any) -> list[dict]:
        from apps.ai.agent_registry import agent_registry
        from apps.ai.serializers import AgentSerializer

        agents = AgentSerializer(
            list(agent_registry.teammates.values()),
            many=True,
            context={'request': request, 'project_id': str(project.id)},
        ).data
        return [self._agent_row(a) for a in agents]

    @staticmethod
    def _agent_row(agent: dict) -> dict:
        return {
            'kind': 'agent',
            'id': f'agent:{agent["slug"]}',
            'name': agent['name'],
            'role': agent['role'],
            'pronouns': agent.get('pronouns') or '',
            'email': agent.get('email') or '',
            'phone': agent.get('phone') or '',
            'avatar_url': agent.get('avatar_url') or '',
            'initials': _initials(agent['name']),
            'team': agent.get('team'),
            'is_owner': False,
            'is_you': False,
            'slug': agent['slug'],
            'intro': agent.get('intro') or '',
            'has_unread': bool(agent.get('has_unread')),
            'latest_message': agent.get('latest_message'),
            'user_id': None,
            'archetype': '',
            'specialization': '',
            'level': None,
            'joined_at': None,
            'onboarding_completed_at': None,
            'role_key': agent.get('role_key') or '',
            'duties': agent.get('duties') or [],
        }


def _human_role(membership, project, *, is_owner: bool) -> str:
    if is_owner:
        return 'Project owner'
    return Disciplines.label_of(membership, project) or 'Teammate'


def _initials(name: str) -> str:
    parts = [p for p in (name or '').split() if p]
    if not parts:
        return '?'
    if len(parts) == 1:
        return parts[0][:2].upper()
    return (parts[0][0] + parts[-1][0]).upper()
