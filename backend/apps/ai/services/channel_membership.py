"""`ProjectChannelMembership` — keep a project's channel rosters in
sync with its human members.

Channels (`ConversationKind.CHANNEL`) are the shared team space, so
every active project member must be a `ConversationParticipant` on
every project channel — otherwise the conversation queryset
(`participants__user=...`) hides the channel from them. 1:1 DMs,
onboarding threads, and meetings stay private and are never touched
here.
"""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.ai.models import Conversation


class ProjectChannelMembership:
    @classmethod
    def add_member_to_project_channels(
        cls, *, project: 'Project', user: 'CustomUser',
    ) -> int:
        """Add `user` to every channel on `project`. Idempotent —
        returns how many new participant rows were created."""
        from apps.ai.models import Conversation, ConversationKind

        channels = Conversation.objects.filter(
            project=project, kind=ConversationKind.CHANNEL,
        )
        added = 0
        for channel in channels:
            if cls._ensure_participant(channel, user):
                added += 1
        return added

    @classmethod
    def remove_member_from_project_channels(
        cls, *, project: 'Project', user: 'CustomUser',
    ) -> int:
        """Drop `user` from every channel on `project`. Mirror of
        `add_member_to_project_channels` — called when a project
        membership is soft-removed so ex-members stop seeing the
        shared team space. Idempotent; returns how many participant
        rows were deleted."""
        from apps.ai.models import ConversationKind, ConversationParticipant

        deleted, _ = ConversationParticipant.objects.filter(
            conversation__project=project,
            conversation__kind=ConversationKind.CHANNEL,
            user=user,
        ).delete()
        return deleted

    @classmethod
    def add_active_members_to_channel(
        cls, *, channel: 'Conversation',
    ) -> int:
        """Add every active member of the channel's project. Used when
        a new channel is created after the team already exists."""
        if channel.project_id is None:
            return 0
        from apps.projects.models import ProjectMembership

        member_ids = (
            ProjectMembership.objects.active()
            .filter(project_id=channel.project_id)
            .values_list('user_id', flat=True)
        )
        from apps.users.models import CustomUser

        added = 0
        for user in CustomUser.objects.filter(pk__in=list(member_ids)):
            if cls._ensure_participant(channel, user):
                added += 1
        return added

    @staticmethod
    def _ensure_participant(channel: 'Conversation', user: 'CustomUser') -> bool:
        from apps.ai.models import ConversationParticipant, ParticipantRole

        _, created = ConversationParticipant.objects.get_or_create(
            conversation=channel,
            user=user,
            defaults={'role_in_convo': ParticipantRole.MEMBER},
        )
        return created
