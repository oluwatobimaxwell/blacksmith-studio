"""`NotificationCountsService` — composes the cheap aggregate counts
that flag pending attention across a project (sidebar badges today,
top-bar bell / mobile notifications drawer tomorrow).

Each domain owns its own truth (Sprint, Call, Conversation,
ProjectDocument, ConversationParticipant). This service
is just a fan-out that asks each one a single yes/no or count
question for one (user, project) pair and returns a flat envelope
the FE serialises straight into whatever surface needs it.

Single round trip, read again by the FE when a `badges`, `notice`
or new-message push says a count moved; the per-row counts (which
channel has unread, which DM has unread) stay on their existing
list endpoints.
"""

from __future__ import annotations

from dataclasses import dataclass

from django.db.models import F, OuterRef, Q, Subquery
from django.utils import timezone

from apps.users.models import CustomUser


@dataclass(frozen=True)
class NotificationCounts:
    has_active_sprint: bool
    # Always 0 or 1 in practice — `one_active_sprint_per_project`
    # unique constraint guarantees it. Exposed as an int anyway for
    # symmetry with the other counts and so callers that want a
    # numeric don't have to special-case the bool.
    active_sprints: int
    # PLANNED sprints — the roadmap queued up after the currently
    # running one. No upper bound from the data model; a project
    # can have a long planned tail.
    upcoming_sprints: int
    upcoming_meetings: int
    unread_channels: int
    unread_docs: int
    unread_dms: int
    open_notes: int


class NotificationCountsService:
    def for_project(
        self, *, user: CustomUser, project_id: str,
    ) -> NotificationCounts:
        active_sprints = self._active_sprints(user, project_id)
        return NotificationCounts(
            has_active_sprint=active_sprints > 0,
            active_sprints=active_sprints,
            upcoming_sprints=self._upcoming_sprints(user, project_id),
            upcoming_meetings=self._upcoming_meetings(user, project_id),
            unread_channels=self._unread_channels(user, project_id),
            unread_docs=self._unread_docs(user, project_id),
            unread_dms=self._unread_dms(user),
            open_notes=self._open_notes(project_id),
        )

    # ── per-domain composers ───────────────────────────────────────

    @staticmethod
    def _active_sprints(user: CustomUser, project_id: str) -> int:
        from apps.sprints.models import Sprint, SprintStatus

        from apps.projects.access import ProjectAccess

        return Sprint.objects.filter(
            ProjectAccess.member_q(user),
            project_id=project_id,
            status=SprintStatus.ACTIVE,
        ).count()

    @staticmethod
    def _upcoming_sprints(user: CustomUser, project_id: str) -> int:
        from apps.sprints.models import Sprint, SprintStatus

        from apps.projects.access import ProjectAccess

        return Sprint.objects.filter(
            ProjectAccess.member_q(user),
            project_id=project_id,
            status=SprintStatus.PLANNED,
        ).count()

    @staticmethod
    def _upcoming_meetings(user: CustomUser, project_id: str) -> int:
        from apps.ai.models import Call, CallStatus, CallType

        return Call.objects.filter(
            user=user,
            project_id=project_id,
            type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            scheduled_at__gte=timezone.now(),
        ).count()

    @staticmethod
    def _unread_channels(user: CustomUser, project_id: str) -> int:
        """Count channels (not DMs) the user is in where there's at
        least one message after their `last_read_at`. Same predicate
        the conversation list serializer uses for per-row
        `has_unread`."""
        from apps.ai.models import (
            Conversation,
            ConversationKind,
            ConversationParticipant,
        )

        my_last_read = ConversationParticipant.objects.filter(
            conversation=OuterRef('pk'), user=user,
        ).values('last_read_at')[:1]
        return (
            Conversation.objects
            .filter(
                participants__user=user,
                kind=ConversationKind.CHANNEL,
                project_id=project_id,
                last_message_at__isnull=False,
            )
            .annotate(_my_last_read_at=Subquery(my_last_read))
            .filter(
                Q(_my_last_read_at__isnull=True)
                | Q(last_message_at__gt=F('_my_last_read_at')),
            )
            .distinct()
            .count()
        )

    @staticmethod
    def _unread_docs(user: CustomUser, project_id: str) -> int:
        """A doc is unread for the caller when they have no read
        receipt or their receipt is older than the doc's
        `updated_at` (the model's `is_read_by` mirrors this).
        Project-scoped — the doc list page is per-project."""
        from apps.projects.models import (
            ProjectDocument,
            ProjectDocumentReadReceipt,
        )

        my_read = ProjectDocumentReadReceipt.objects.filter(
            document=OuterRef('pk'), user=user,
        ).values('last_read_at')[:1]
        return (
            ProjectDocument.objects
            .filter(project_id=project_id)
            .released()
            .annotate(_my_read_at=Subquery(my_read))
            .filter(
                Q(_my_read_at__isnull=True)
                | Q(_my_read_at__lt=F('updated_at')),
            )
            .count()
        )

    @staticmethod
    def _open_notes(project_id: str) -> int:
        """Captured-state notes only — `in_brief` notes have already
        been on the planner's table this cycle, so they shouldn't keep
        the badge lit."""
        from apps.projects.models import ProjectNote
        from apps.projects.models.note import NoteState

        return ProjectNote.objects.filter(
            project_id=project_id, state=NoteState.CAPTURED,
        ).count()

    @staticmethod
    def _unread_dms(user: CustomUser) -> int:
        """Number of agent DMs with unread messages. DMs aren't
        project-scoped today so this is a workspace-level number; the
        Team rail surfaces per-agent badges from `useAgentsUnread`."""
        from apps.ai.models import (
            Conversation,
            ConversationKind,
            ConversationParticipant,
        )

        my_last_read = ConversationParticipant.objects.filter(
            conversation=OuterRef('pk'), user=user,
        ).values('last_read_at')[:1]
        return (
            Conversation.objects
            .filter(
                participants__user=user,
                kind=ConversationKind.ONE_TO_ONE,
                last_message_at__isnull=False,
            )
            .annotate(_my_last_read_at=Subquery(my_last_read))
            .filter(
                Q(_my_last_read_at__isnull=True)
                | Q(last_message_at__gt=F('_my_last_read_at')),
            )
            .distinct()
            .count()
        )
