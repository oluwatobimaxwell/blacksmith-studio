"""Behaviour for `NotificationCountsService` + `NotificationCountsView`.

The service composes six counts from five domains; tests seed the
minimum data each composer cares about and check the right number
falls out. The view tests only cover request-shape concerns
(auth, project_id required, cross-tenant 404)."""

from __future__ import annotations

from datetime import date, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient, APITestCase

from apps.ai.models import (
    Call,
    CallKind,
    CallStatus,
    CallType,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
)
from apps.projects.models import (
    Archetype,
    Project,
    ProjectDocument,
    SetupPath,
    Specialization,
)
from apps.sprints.models import Sprint, SprintStatus
from apps.users.models import CustomUser

from apps.notifications.services import NotificationCountsService


def _user_and_project(email: str = 'apprentice@example.com') -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email=email, password='hunter22', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _seed_channel(
    user: CustomUser, project: Project, *, title='general',
) -> Conversation:
    convo = Conversation.objects.create(
        project=project, kind=ConversationKind.CHANNEL,
        title=title, topic='Daily',
    )
    ConversationParticipant.objects.create(conversation=convo, user=user)
    return convo


def _seed_dm(user: CustomUser, *, agent='adaeze') -> Conversation:
    convo = Conversation.objects.create(
        project=None, kind=ConversationKind.ONE_TO_ONE,
    )
    ConversationParticipant.objects.create(conversation=convo, user=user)
    ConversationParticipant.objects.create(conversation=convo, agent_slug=agent)
    return convo


def _post_agent_message(convo: Conversation, agent='adaeze') -> Message:
    # `sender_user=None` is enough to mark this as an agent-side
    # message for unread accounting; `Message.save` auto-bumps
    # `last_message_at` so we don't need to touch it here.
    del agent  # kept in signature so callsites read clearly
    msg = Message.objects.create(
        conversation=convo, role='assistant',
        content_blocks=[{'type': 'text', 'text': 'hi'}],
    )
    convo.refresh_from_db()
    return msg


class NotificationCountsServiceTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _user_and_project()
        self.service = NotificationCountsService()

    def _counts(self):
        return self.service.for_project(
            user=self.user, project_id=str(self.project.id),
        )

    def test_should_return_all_zero_for_empty_project(self) -> None:
        b = self._counts()
        self.assertFalse(b.has_active_sprint)
        self.assertEqual(b.active_sprints, 0)
        self.assertEqual(b.upcoming_sprints, 0)
        self.assertEqual(b.upcoming_meetings, 0)
        self.assertEqual(b.unread_channels, 0)
        self.assertEqual(b.unread_docs, 0)
        self.assertEqual(b.unread_dms, 0)
        self.assertEqual(b.open_notes, 0)

    def test_should_flag_active_sprint(self) -> None:
        Sprint.objects.create(
            project=self.project, number=1, name='S1',
            status=SprintStatus.ACTIVE,
            start_date=date.today(), end_date=date.today() + timedelta(days=7),
        )
        b = self._counts()
        self.assertTrue(b.has_active_sprint)
        self.assertEqual(b.active_sprints, 1)

    def test_should_count_upcoming_sprints(self) -> None:
        # Two PLANNED → counted as upcoming.
        Sprint.objects.create(
            project=self.project, number=1, name='S1',
            status=SprintStatus.PLANNED,
            start_date=date.today() + timedelta(days=7),
            end_date=date.today() + timedelta(days=14),
        )
        Sprint.objects.create(
            project=self.project, number=2, name='S2',
            status=SprintStatus.PLANNED,
            start_date=date.today() + timedelta(days=14),
            end_date=date.today() + timedelta(days=21),
        )
        # ACTIVE / COMPLETED / ARCHIVED → not upcoming.
        Sprint.objects.create(
            project=self.project, number=3, name='S3',
            status=SprintStatus.ACTIVE,
            start_date=date.today(), end_date=date.today() + timedelta(days=7),
        )
        Sprint.objects.create(
            project=self.project, number=4, name='S4',
            status=SprintStatus.COMPLETED,
            start_date=date.today() - timedelta(days=14),
            end_date=date.today() - timedelta(days=7),
        )
        b = self._counts()
        self.assertEqual(b.upcoming_sprints, 2)
        self.assertEqual(b.active_sprints, 1)

    def test_should_count_only_future_scheduled_meetings(self) -> None:
        now = timezone.now()
        Call.objects.create(
            user=self.user, project=self.project,
            kind=CallKind.GROUP, type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            scheduled_at=now + timedelta(hours=1),
        )
        Call.objects.create(
            user=self.user, project=self.project,
            kind=CallKind.GROUP, type=CallType.SCHEDULED,
            status=CallStatus.SCHEDULED,
            scheduled_at=now - timedelta(hours=1),  # past — excluded
        )
        Call.objects.create(
            user=self.user, project=self.project,
            kind=CallKind.GROUP, type=CallType.SCHEDULED,
            status=CallStatus.COMPLETED,
            scheduled_at=now + timedelta(hours=1),  # done — excluded
        )
        self.assertEqual(self._counts().upcoming_meetings, 1)

    def test_should_count_unread_channels(self) -> None:
        # Channel A: agent posted, user hasn't read — counts.
        a = _seed_channel(self.user, self.project, title='alpha')
        _post_agent_message(a)
        # Channel B: agent posted, user marked read — doesn't count.
        b = _seed_channel(self.user, self.project, title='beta')
        _post_agent_message(b)
        ConversationParticipant.objects.filter(
            conversation=b, user=self.user,
        ).update(last_read_at=timezone.now() + timedelta(minutes=1))
        # Channel C: no messages — doesn't count.
        _seed_channel(self.user, self.project, title='gamma')
        self.assertEqual(self._counts().unread_channels, 1)

    def test_should_count_unread_docs(self) -> None:
        d1 = ProjectDocument.objects.create(
            project=self.project, kind='requirements',
            title='Req', body='body',
        )
        d2 = ProjectDocument.objects.create(
            project=self.project, kind='goals',
            title='Goals', body='body',
        )
        # d2 read after its update — doesn't count.
        d2.mark_read(self.user)
        self.assertEqual(self._counts().unread_docs, 1)
        self.assertFalse(d1.is_read_by(self.user))

    def test_should_count_unread_dms(self) -> None:
        dm_unread = _seed_dm(self.user, agent='adaeze')
        _post_agent_message(dm_unread, agent='adaeze')
        dm_read = _seed_dm(self.user, agent='naledi')
        _post_agent_message(dm_read, agent='naledi')
        ConversationParticipant.objects.filter(
            conversation=dm_read, user=self.user,
        ).update(last_read_at=timezone.now() + timedelta(minutes=1))
        self.assertEqual(self._counts().unread_dms, 1)

    def test_should_count_open_notes_in_captured_state_only(self) -> None:
        from apps.projects.models import ProjectNote
        from apps.projects.models.note import NoteState

        # Captured — counts.
        ProjectNote.objects.create(
            project=self.project, body='fresh',
            state=NoteState.CAPTURED,
        )
        ProjectNote.objects.create(
            project=self.project, body='fresh too',
            state=NoteState.CAPTURED,
        )
        # Already considered / linked / addressed — don't count.
        ProjectNote.objects.create(
            project=self.project, body='considered',
            state=NoteState.IN_BRIEF,
        )
        ProjectNote.objects.create(
            project=self.project, body='taken',
            state=NoteState.IN_TASK,
        )
        ProjectNote.objects.create(
            project=self.project, body='done',
            state=NoteState.ADDRESSED,
        )
        self.assertEqual(self._counts().open_notes, 2)

    def test_should_scope_to_this_project_for_per_project_counts(self) -> None:
        # Another project under the same user — shouldn't bleed into
        # the per-project counts.
        other = Project.objects.create(
            user=self.user, name='Other',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        Sprint.objects.create(
            project=other, number=1, name='S',
            status=SprintStatus.ACTIVE,
            start_date=date.today(), end_date=date.today() + timedelta(days=7),
        )
        Sprint.objects.create(
            project=other, number=2, name='S',
            status=SprintStatus.PLANNED,
            start_date=date.today() + timedelta(days=7),
            end_date=date.today() + timedelta(days=14),
        )
        b = self._counts()
        self.assertFalse(b.has_active_sprint)
        self.assertEqual(b.active_sprints, 0)
        self.assertEqual(b.upcoming_sprints, 0)


class NotificationCountsViewTests(APITestCase):
    def setUp(self) -> None:
        self.user, self.project = _user_and_project()
        self.client: APIClient
        self.client.force_authenticate(user=self.user)

    def test_should_return_envelope(self) -> None:
        r = self.client.get(
            '/api/notifications/counts/',
            {'project_id': str(self.project.id)},
        )
        self.assertEqual(r.status_code, 200)
        self.assertGreaterEqual(
            set(r.data.keys()),
            {
                'has_active_sprint', 'active_sprints', 'upcoming_sprints',
                'upcoming_meetings',
                'unread_channels', 'unread_docs',
                'unread_dms',
                'open_notes',
            },
        )

    def test_should_require_project_id(self) -> None:
        r = self.client.get('/api/notifications/counts/')
        self.assertEqual(r.status_code, 400)

    def test_should_404_for_other_users_project(self) -> None:
        intruder = CustomUser.objects.create_user(
            email='other@example.com', password='x',
        )
        self.client.force_authenticate(user=intruder)
        r = self.client.get(
            '/api/notifications/counts/',
            {'project_id': str(self.project.id)},
        )
        self.assertEqual(r.status_code, 404)
