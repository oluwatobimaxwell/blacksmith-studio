"""Tests for clearing a conversation's history.

Two things have to hold. The wipe has to be total — the transcript the
reader sees and the history the model replays are the same rows, so
neither may survive. And the gate has to match the shape of the room:
a channel is shared team space, a DM belongs to the people in it.
"""

from __future__ import annotations

from unittest.mock import MagicMock

from django.core.cache import cache
from django.test import TestCase

from apps.ai.models import (
    AgentRun,
    AgentRunStatus,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageAttachment,
    MessageRole,
)
from apps.ai.services.conversation_authority import ConversationAuthority
from apps.ai.services.conversation_clear_service import ConversationClearService
from apps.ai.services.exceptions import ConversationAccessDenied, ConversationClearForbidden
from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='T',
    )


def _project(owner: CustomUser, *, repo: str = '') -> Project:
    return Project.objects.create(
        user=owner, name='Clear', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        repo_full_name=repo,
    )


def _conversation(
    project: Project, *, kind: str = ConversationKind.CHANNEL,
) -> Conversation:
    convo = Conversation.objects.create(
        kind=kind, project=project, topic='Sprint 01',
    )
    AgentRun.objects.create(
        conversation=convo, agent_slug='adaeze',
        status=AgentRunStatus.FAILED, error_message='boom',
        total_input_tokens=9_000, total_output_tokens=1_000,
    )
    return convo


def _join(convo: Conversation, user: CustomUser) -> ConversationParticipant:
    return ConversationParticipant.objects.create(
        conversation=convo, user=user, last_read_at=None,
    )


def _say(convo: Conversation, user: CustomUser, text: str = 'hello') -> Message:
    return Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': text}],
        sender_user=user,
    )


def _service() -> ConversationClearService:
    """Never reaches storage or Anthropic — those are covered
    separately; here we care about rows and rules."""
    return ConversationClearService(file_stores=[])


class ClearWipesEverythingTests(TestCase):
    def setUp(self) -> None:
        cache.clear()
        self.owner = _user('owner@example.com')
        self.project = _project(self.owner)
        self.convo = _conversation(self.project)
        _join(self.convo, self.owner)
        _say(self.convo, self.owner)
        _say(self.convo, self.owner, 'and another')

    def test_should_delete_every_message(self) -> None:
        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(
            Message.objects.filter(conversation=self.convo).count(), 0,
        )

    def test_should_leave_the_model_no_history_to_replay(self) -> None:
        """The serializer reads the same rows the client does, so an
        emptied thread has to serialize to nothing."""
        from apps.ai.framework.runner import HistorySerializer

        run = self.convo.agent_runs.first()
        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(HistorySerializer(self.convo, run).serialize(), [])

    def test_should_invalidate_a_cache_populated_before_the_clear(self) -> None:
        """`HistorySerializer` caches what it last serialized, keyed on
        the conversation and a watermark into its messages. Deleting the
        rows doesn't itself tell that cache anything — without an
        explicit bump, its watermark would still "match" an empty table
        and it would keep replaying the pre-clear history forever."""
        from apps.ai.framework.runner import HistorySerializer

        run = self.convo.agent_runs.first()
        before = HistorySerializer(self.convo, run).serialize()
        self.assertNotEqual(before, [])

        with self.captureOnCommitCallbacks(execute=True):
            _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(HistorySerializer(self.convo, run).serialize(), [])

    def test_should_reset_the_agent_run(self) -> None:
        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        run = self.convo.agent_runs.get()
        self.assertEqual(run.status, AgentRunStatus.IDLE)
        self.assertEqual(run.error_message, '')
        self.assertEqual(run.total_input_tokens, 0)
        self.assertEqual(run.total_output_tokens, 0)

    def test_should_clear_the_conversations_recency_watermark(self) -> None:
        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.convo.refresh_from_db()
        self.assertIsNone(self.convo.last_message_at)

    def test_should_not_leave_the_thread_reading_as_unread(self) -> None:
        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        participant = ConversationParticipant.objects.get(
            conversation=self.convo, user=self.owner,
        )
        self.assertIsNotNone(participant.last_read_at)

    def test_should_delete_attachment_rows(self) -> None:
        message = _say(self.convo, self.owner, 'with a file')
        MessageAttachment.objects.create(
            message=message, file='chat-attachments/x/notes.md',
            original_name='notes.md', content_type='text/markdown', size=4,
        )

        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(MessageAttachment.objects.count(), 0)

    def test_should_purge_the_uploaded_files_behind_them(self) -> None:
        """The bytes go only after the delete commits — a rolled-back
        clear must not destroy files the surviving rows still name."""
        message = _say(self.convo, self.owner, 'with a file')
        MessageAttachment.objects.create(
            message=message, file='chat-attachments/x/shot.png',
            original_name='shot.png', content_type='image/png', size=4,
            anthropic_file_id='file_xyz', deepseek_file_id='file-api-abc',
        )
        anthropic = MagicMock(FILE_ID_FIELD='anthropic_file_id')
        deepseek = MagicMock(FILE_ID_FIELD='deepseek_file_id')

        with self.captureOnCommitCallbacks(execute=True):
            ConversationClearService(file_stores=[anthropic, deepseek]).clear(
                user=self.owner, conversation_id=str(self.convo.pk),
            )

        anthropic.delete.assert_called_once_with('file_xyz')
        deepseek.delete.assert_called_once_with('file-api-abc')


class ChannelClearPermissionTests(TestCase):
    """A channel is shared team space — clearing it is governance."""

    def setUp(self) -> None:
        self.owner = _user('proj-owner@example.com')
        self.project = _project(self.owner)
        self.convo = _conversation(self.project)
        _join(self.convo, self.owner)

    def _teammate_on_channel(self) -> CustomUser:
        teammate = _user('teammate@example.com')
        _join(self.convo, teammate)
        return teammate

    def _academy(self) -> Organization:
        """The academy the project belongs to. `Project.organization` is
        the live relation — every project gets one on save — so that is
        what authority is resolved through."""
        existing = getattr(self, '_org', None)
        if existing is not None:
            return existing
        org = Organization.objects.create(
            name='Academy', slug='academy', created_by=self.owner,
        )
        self.project.organization = org
        self.project.save(update_fields=['organization'])
        self._org = org
        return org

    def _staff(self, role: str) -> CustomUser:
        person = _user(f'{role}@example.com')
        OrganizationManager.objects.create(
            organization=self._academy(), user=person, role=role,
            status=ManagerStatus.ACTIVE,
        )
        return person

    def test_should_let_the_project_owner_clear(self) -> None:
        _say(self.convo, self.owner)

        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(Message.objects.count(), 0)

    def test_should_let_an_academy_owner_admin_or_instructor_clear(
        self,
    ) -> None:
        for role in (
            ManagerRole.OWNER, ManagerRole.ADMIN, ManagerRole.INSTRUCTOR,
        ):
            with self.subTest(role=role):
                staff = self._staff(role)
                _say(self.convo, self.owner)

                _service().clear(
                    user=staff, conversation_id=str(self.convo.pk),
                )

                self.assertEqual(Message.objects.count(), 0)

    def test_should_refuse_a_plain_teammate(self) -> None:
        teammate = self._teammate_on_channel()
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationClearForbidden):
            _service().clear(
                user=teammate, conversation_id=str(self.convo.pk),
            )
        self.assertEqual(Message.objects.count(), 1)

    def test_should_refuse_billing_staff(self) -> None:
        """Billing is governance-adjacent but has no business in a
        team's conversations."""
        billing = self._staff(ManagerRole.BILLING)
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationAccessDenied):
            _service().clear(
                user=billing, conversation_id=str(self.convo.pk),
            )
        self.assertEqual(Message.objects.count(), 1)

    def test_should_hide_the_channel_from_an_unrelated_user(self) -> None:
        """No relationship to the thread at all gets the same answer as
        a thread that doesn't exist."""
        stranger = _user('stranger@example.com')
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationAccessDenied):
            _service().clear(
                user=stranger, conversation_id=str(self.convo.pk),
            )

    def test_should_refuse_a_workspace_channel_with_no_project(self) -> None:
        """No project means no owner and no overseeing academy, so
        there is nobody the rule can name."""
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=None, topic='Workspace',
        )
        _join(convo, self.owner)

        with self.assertRaises(ConversationClearForbidden):
            _service().clear(user=self.owner, conversation_id=str(convo.pk))

    def test_should_ignore_staff_of_another_academy(self) -> None:
        """Authority is scoped to the project's own org — being an
        instructor somewhere else is not a claim on this room."""
        self._academy()
        outsider = _user('other-academy@example.com')
        other_org = Organization.objects.create(
            name='Other Academy', slug='other-academy', created_by=outsider,
        )
        OrganizationManager.objects.create(
            organization=other_org, user=outsider,
            role=ManagerRole.INSTRUCTOR, status=ManagerStatus.ACTIVE,
        )
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationAccessDenied):
            _service().clear(
                user=outsider, conversation_id=str(self.convo.pk),
            )
        self.assertEqual(Message.objects.count(), 1)

    def test_should_ignore_an_inactive_manager(self) -> None:
        staff = self._staff(ManagerRole.ADMIN)
        OrganizationManager.objects.filter(user=staff).update(
            status=ManagerStatus.REMOVED,
        )
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationAccessDenied):
            _service().clear(user=staff, conversation_id=str(self.convo.pk))


class DirectMessageClearPermissionTests(TestCase):
    """A DM belongs to the people in it — either side may clear it, and
    it clears for both, because there is one thread and not one per
    reader."""

    def setUp(self) -> None:
        self.owner = _user('dm-owner@example.com')
        self.project = _project(self.owner)
        self.convo = _conversation(
            self.project, kind=ConversationKind.ONE_TO_ONE,
        )
        _join(self.convo, self.owner)

    def test_should_let_a_participant_clear_their_agent_dm(self) -> None:
        _say(self.convo, self.owner)

        _service().clear(user=self.owner, conversation_id=str(self.convo.pk))

        self.assertEqual(Message.objects.count(), 0)

    def test_should_let_either_side_of_a_human_dm_clear(self) -> None:
        teammate = _user('dm-teammate@example.com')
        _join(self.convo, teammate)
        _say(self.convo, self.owner)

        _service().clear(user=teammate, conversation_id=str(self.convo.pk))

        self.assertEqual(Message.objects.count(), 0)

    def test_should_refuse_someone_who_is_not_in_the_dm(self) -> None:
        stranger = _user('dm-stranger@example.com')
        _say(self.convo, self.owner)

        with self.assertRaises(ConversationAccessDenied):
            _service().clear(
                user=stranger, conversation_id=str(self.convo.pk),
            )
        self.assertEqual(Message.objects.count(), 1)


class CanClearAgreesWithEnforcementTests(TestCase):
    """`can_clear` drives the button. A button that 403s is worse than
    no button, so the advertised answer and the enforced one must be
    the same answer."""

    def setUp(self) -> None:
        self.owner = _user('agree-owner@example.com')
        self.project = _project(self.owner)

    def _assert_agrees(self, convo: Conversation, user: CustomUser) -> None:
        service = _service()
        advertised = ConversationAuthority().may_clear(
            user=user, conversation=convo,
        ).state
        try:
            service.clear(user=user, conversation_id=str(convo.pk))
            enforced = True
        except (ConversationAccessDenied, ConversationClearForbidden):
            enforced = False
        self.assertEqual(advertised, enforced)

    def test_should_agree_for_the_channel_owner(self) -> None:
        convo = _conversation(self.project)
        _join(convo, self.owner)
        self._assert_agrees(convo, self.owner)

    def test_should_agree_for_a_channel_teammate(self) -> None:
        convo = _conversation(self.project)
        teammate = _user('agree-teammate@example.com')
        _join(convo, teammate)
        self._assert_agrees(convo, teammate)

    def test_should_agree_for_a_dm_participant(self) -> None:
        convo = _conversation(
            self.project, kind=ConversationKind.ONE_TO_ONE,
        )
        _join(convo, self.owner)
        self._assert_agrees(convo, self.owner)

    def test_should_agree_for_a_stranger(self) -> None:
        convo = _conversation(self.project)
        self._assert_agrees(convo, _user('agree-stranger@example.com'))
