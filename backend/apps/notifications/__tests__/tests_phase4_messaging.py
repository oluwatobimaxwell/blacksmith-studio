"""Phase 4 coverage: CHANNEL_MENTIONED dispatch from `MessagePersister`
+ DM_UNREAD_DIGEST sweep + handler render."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.ai.models import (
    AgentRun,
    AgentRunStatus,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
)
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser

from apps.notifications.enums import NotificationEvent
from apps.notifications.handlers.messaging.helpers import (
    digest_subject_id,
    mentions_apprentice,
)
from apps.notifications.models import NotificationReceipt
from apps.notifications.services import MessagingNotifier, NotificationDispatcher


def _seed_user_and_project() -> tuple[CustomUser, Project]:
    user = CustomUser.objects.create_user(
        email='ph4@example.com', password='x', first_name='Mae',
    )
    project = Project.objects.create(
        user=user, name='Lendkit',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    return user, project


def _seed_channel(user, project) -> Conversation:
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL,
        project=project,
        title='#sprint-planning',
    )
    ConversationParticipant.objects.create(conversation=convo, user=user)
    ConversationParticipant.objects.create(
        conversation=convo, agent_slug='adaeze',
    )
    return convo


def _seed_dm(user, project, *, agent_slug: str = 'adaeze') -> Conversation:
    dm = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    ConversationParticipant.objects.create(conversation=dm, user=user)
    ConversationParticipant.objects.create(
        conversation=dm, agent_slug=agent_slug,
    )
    return dm


def _add_agent_message(convo, *, text: str) -> Message:
    # AgentRun is unique per (conversation, agent_slug). Re-use the
    # existing row when this is the second message off the same run.
    run, _ = AgentRun.objects.get_or_create(
        conversation=convo, agent_slug='adaeze',
        defaults={'status': AgentRunStatus.COMPLETED},
    )
    return Message.objects.create(
        conversation=convo,
        role=MessageRole.ASSISTANT,
        content_blocks=[{'type': 'text', 'text': text}],
        produced_by_run=run,
    )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class MentionsApprenticeHelperTests(TestCase):
    def test_matches_apprentice_slug(self) -> None:
        self.assertTrue(mentions_apprentice('hey @apprentice take a look'))

    def test_matches_you_and_me(self) -> None:
        self.assertTrue(mentions_apprentice('cc @you'))
        self.assertTrue(mentions_apprentice('over to @me'))

    def test_matches_first_name(self) -> None:
        self.assertTrue(
            mentions_apprentice('great point @mae', first_name='Mae'),
        )

    def test_skips_unrelated_mentions(self) -> None:
        self.assertFalse(
            mentions_apprentice('cc @tunde', first_name='Mae'),
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class MessagingNotifierTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_dispatches_channel_mentioned_for_apprentice_mention(
        self,
    ) -> None:
        convo = _seed_channel(self.user, self.project)
        msg = _add_agent_message(convo, text='hey @apprentice take a look')

        MessagingNotifier().notify_assistant_posted(msg)

        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.CHANNEL_MENTIONED.value,
        )
        self.assertEqual(receipts.count(), 1)
        receipt = receipts.first()
        self.assertIn('mentioned', receipt.title)

    def test_skips_when_user_already_read_the_channel(self) -> None:
        convo = _seed_channel(self.user, self.project)
        msg = _add_agent_message(convo, text='hey @apprentice')
        # Mark the participant as having read past the message.
        ConversationParticipant.objects.filter(
            conversation=convo, user=self.user,
        ).update(last_read_at=msg.created_at + timedelta(seconds=1))

        MessagingNotifier().notify_assistant_posted(msg)
        self.assertEqual(
            NotificationReceipt.objects.filter(user=self.user).count(),
            0,
        )

    def test_skips_when_no_apprentice_mention(self) -> None:
        convo = _seed_channel(self.user, self.project)
        msg = _add_agent_message(convo, text='cc @tunde let us know')

        MessagingNotifier().notify_assistant_posted(msg)
        self.assertEqual(
            NotificationReceipt.objects.filter(user=self.user).count(),
            0,
        )

    def test_skips_for_non_channel_conversations(self) -> None:
        dm = _seed_dm(self.user, self.project)
        msg = _add_agent_message(dm, text='hey @apprentice')

        MessagingNotifier().notify_assistant_posted(msg)
        self.assertEqual(
            NotificationReceipt.objects.filter(user=self.user).count(),
            0,
        )

    def test_long_subject_id_fits_widened_field(self) -> None:
        """Regression: composite subject_id was overflowing the old
        64-char field. The dispatcher should accept arbitrarily-long
        composite keys (debounce buckets, hashes, date strings) so a
        future composite that does exceed 64 chars doesn't crash."""
        long_subject_id = 'x' * 150
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.CHANNEL_MENTIONED,
            subject_id=long_subject_id,
            context={
                'conversation_id': 'c-1',
                'project_id': str(self.project.pk),
                'sender_label': 'Tunde',
                'snippet': 'hey @apprentice',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertEqual(receipt.subject_id, long_subject_id)

    def test_repeat_mentions_inside_bucket_collapse_to_one(self) -> None:
        convo = _seed_channel(self.user, self.project)
        first = _add_agent_message(convo, text='hey @apprentice')
        # A second mention from a second message in the same 5-min
        # bucket — should dedupe at the receipt layer.
        second = _add_agent_message(convo, text='still here @apprentice?')

        notifier = MessagingNotifier()
        notifier.notify_assistant_posted(first)
        notifier.notify_assistant_posted(second)

        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=self.user,
                event_kind=NotificationEvent.CHANNEL_MENTIONED.value,
            ).count(),
            1,
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class DmUnreadDigestSweepTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_dispatches_one_digest_per_user_with_unread_dms(self) -> None:
        from apps.notifications.tasks.dm_unread_digest import dm_unread_digest_sweep

        dm = _seed_dm(self.user, self.project, agent_slug='adaeze')
        msg = _add_agent_message(dm, text='ping')
        # Bump conversation's last_message_at so the sweep filter
        # picks it up (matches Message.save behaviour).
        Conversation.objects.filter(pk=dm.pk).update(
            last_message_at=msg.created_at,
        )

        result = dm_unread_digest_sweep()
        self.assertEqual(result['users_notified'], 1)

        receipts = NotificationReceipt.objects.filter(
            user=self.user,
            event_kind=NotificationEvent.DM_UNREAD_DIGEST.value,
        )
        self.assertEqual(receipts.count(), 1)
        receipt = receipts.first()
        # Subject_id is today's date string for the daily dedupe.
        self.assertEqual(receipt.subject_id, digest_subject_id(timezone.now()))
        self.assertIn(' unread ', receipt.title)

    def test_skips_users_with_no_unread_dms(self) -> None:
        from apps.notifications.tasks.dm_unread_digest import dm_unread_digest_sweep

        dm = _seed_dm(self.user, self.project)
        msg = _add_agent_message(dm, text='ping')
        Conversation.objects.filter(pk=dm.pk).update(
            last_message_at=msg.created_at,
        )
        # Mark the user as having read past the message.
        ConversationParticipant.objects.filter(
            conversation=dm, user=self.user,
        ).update(last_read_at=msg.created_at + timedelta(seconds=1))

        result = dm_unread_digest_sweep()
        self.assertEqual(result['users_notified'], 0)

    def test_re_runs_same_day_are_idempotent(self) -> None:
        from apps.notifications.tasks.dm_unread_digest import dm_unread_digest_sweep

        dm = _seed_dm(self.user, self.project)
        msg = _add_agent_message(dm, text='ping')
        Conversation.objects.filter(pk=dm.pk).update(
            last_message_at=msg.created_at,
        )

        dm_unread_digest_sweep()
        dm_unread_digest_sweep()
        self.assertEqual(
            NotificationReceipt.objects.filter(
                user=self.user,
                event_kind=NotificationEvent.DM_UNREAD_DIGEST.value,
            ).count(),
            1,
        )


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class Phase4HandlerRenderTests(TestCase):
    def setUp(self) -> None:
        self.user, self.project = _seed_user_and_project()

    def test_channel_mentioned_renders(self) -> None:
        convo = _seed_channel(self.user, self.project)
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.CHANNEL_MENTIONED,
            subject_id=f'{convo.pk}:once',
            context={
                'conversation_id': str(convo.pk),
                'project_id': str(self.project.pk),
                'sender_label': 'Adaeze',
                'snippet': 'hey @apprentice take a look',
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('mentioned', receipt.title.lower())
        self.assertIn(str(convo.pk), receipt.action_url)

    def test_dm_unread_digest_renders(self) -> None:
        today = digest_subject_id(timezone.now())
        receipt = NotificationDispatcher().dispatch(
            user=self.user,
            event=NotificationEvent.DM_UNREAD_DIGEST,
            subject_id=today,
            context={
                'date': today,
                'total_unread': 3,
                'rows': [
                    {
                        'agent_slug': 'naledi',
                        'agent_label': 'Naledi',
                        'unread_count': 2,
                        'preview': 'Have you seen the latest…',
                        'conversation_id': 'x',
                        'project_id': '',
                    },
                    {
                        'agent_slug': 'adaeze',
                        'agent_label': 'Adaeze',
                        'unread_count': 1,
                        'preview': 'Quick sync?',
                        'conversation_id': 'y',
                        'project_id': '',
                    },
                ],
            },
        )
        self.assertIsNotNone(receipt)
        self.assertIn('unread', receipt.title.lower())
        self.assertIn('Naledi', receipt.body)


@override_settings(EMAIL_BACKEND='django.core.mail.backends.locmem.EmailBackend')
class HandlerRegistryPhase4Tests(TestCase):
    def test_registry_includes_phase4_events(self) -> None:
        from apps.notifications.handlers.registry import registered_events
        events = set(registered_events())
        self.assertIn('channel_mentioned', events)
        self.assertIn('dm_unread_digest', events)
