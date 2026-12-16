"""Tests for `SerializedEntryCache` and the caching behaviour it gives
`HistorySerializer`.

`tests_runner_serialize.py` never calls `.serialize()` twice for the
same conversation, so it can't exercise any of this — a stale-cache
bug only shows up on a *second* read. Every integration test here
proves the cache is actually being consulted (not just present and
unused) by mutating an already-cached message directly in the
database, bypassing every real write path, and checking whether the
old or new text comes back.
"""

from __future__ import annotations

from unittest.mock import MagicMock, patch

from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase

from apps.ai.framework.runner import (
    AttachmentInflater,
    HistorySerializer,
    SerializedEntryCache,
)
from apps.ai.framework.models.providers import AnthropicFileStore, DeepSeekFileStore
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
    Message,
    MessageRole,
    ParticipantRole,
)
from apps.ai.services.agent_service import AgentService
from apps.ai.utils import AttachmentContent
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _user(email: str) -> CustomUser:
    return CustomUser.objects.create_user(
        email=email, password='x', first_name='T',
    )


def _project(owner: CustomUser) -> Project:
    return Project.objects.create(
        user=owner, name='Caching', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )


def _channel(project: Project) -> tuple[Conversation, AgentRun]:
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Caching',
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')
    return convo, run


def _say(convo: Conversation, user: CustomUser, text: str) -> Message:
    return Message.objects.create(
        conversation=convo, role=MessageRole.USER, sender_user=user,
        content_blocks=[{'type': 'text', 'text': text}],
    )


def _set_text(message: Message, text: str) -> None:
    """Mutate a persisted message's content directly, bypassing every
    real write path — and therefore every real invalidation hook too.
    Used to prove a *second* `serialize()` call answers from the cache
    rather than the database: if it did read the row, this is what it
    would see instead of what was cached."""
    Message.objects.filter(pk=message.pk).update(
        content_blocks=[{'type': 'text', 'text': text}],
    )


def _texts(serialized: list[dict]) -> str:
    return ' '.join(
        block.get('text', '')
        for entry in serialized
        for block in entry['content']
        if isinstance(block, dict) and block.get('type') == 'text'
    )


class SerializedEntryCacheTests(TestCase):
    """Unit-level: the cache primitive on its own, independent of
    `HistorySerializer`."""

    def setUp(self) -> None:
        cache.clear()
        self.convo, self.run = _channel(_project(_user('cache-unit@example.com')))

    def test_should_miss_on_a_cold_start(self) -> None:
        _, cached = SerializedEntryCache(self.convo, self.run).read()
        self.assertIsNone(cached)

    def test_should_round_trip_what_it_stores(self) -> None:
        entries = [{'role': 'user', 'content': [{'type': 'text', 'text': 'hi'}]}]
        generation, _ = SerializedEntryCache(self.convo, self.run).read()

        SerializedEntryCache(self.convo, self.run).write(
            generation, watermark_id='msg-1', watermark_created_at='irrelevant',
            entries=entries,
        )
        _, cached = SerializedEntryCache(self.convo, self.run).read()

        self.assertEqual(cached['entries'], entries)
        self.assertEqual(cached['watermark_id'], 'msg-1')

    def test_invalidate_makes_the_next_read_miss(self) -> None:
        c = SerializedEntryCache(self.convo, self.run)
        generation, _ = c.read()
        c.write(generation, watermark_id='msg-1', watermark_created_at='x', entries=[{'a': 1}])

        SerializedEntryCache.invalidate(self.convo.pk)

        _, cached = c.read()
        self.assertIsNone(cached)

    def test_a_read_taken_before_an_invalidation_must_not_be_written_after_it(
        self,
    ) -> None:
        """Guards against reintroducing the bug `read()`/`write()`
        replaced: a `generation` fetched once and reused across an
        entire turn would let an in-flight tool loop keep writing under
        a generation a concurrent edit or clear had already retired,
        resurrecting exactly the entry the invalidation was meant to
        retire. `write()` must commit under the generation `read()`
        actually returned, not a fresh one taken later — which this
        proves by deliberately calling `write()` with a generation from
        BEFORE the bump, matching what a memoized read would do."""
        c = SerializedEntryCache(self.convo, self.run)
        stale_generation, _ = c.read()

        SerializedEntryCache.invalidate(self.convo.pk)
        c.write(
            stale_generation, watermark_id='msg-1', watermark_created_at='x',
            entries=[{'a': 1}],
        )

        _, cached = c.read()
        self.assertIsNone(cached)

    def test_invalidating_one_conversation_leaves_another_untouched(self) -> None:
        other_convo, other_run = _channel(
            _project(_user('cache-unit-2@example.com')),
        )
        mine = SerializedEntryCache(self.convo, self.run)
        theirs = SerializedEntryCache(other_convo, other_run)
        mine_generation, _ = mine.read()
        theirs_generation, _ = theirs.read()
        mine.write(
            mine_generation, watermark_id='msg-1', watermark_created_at='x',
            entries=[{'a': 1}],
        )
        theirs.write(
            theirs_generation, watermark_id='msg-2', watermark_created_at='x',
            entries=[{'b': 2}],
        )

        SerializedEntryCache.invalidate(self.convo.pk)

        _, mine_cached = mine.read()
        _, theirs_cached = theirs.read()
        self.assertIsNone(mine_cached)
        self.assertIsNotNone(theirs_cached)

    def test_invalidate_before_anything_was_ever_cached_is_a_no_op(self) -> None:
        # No prior write — the generation key doesn't exist yet.
        SerializedEntryCache.invalidate(self.convo.pk)

        _, cached = SerializedEntryCache(self.convo, self.run).read()
        self.assertIsNone(cached)


class HistorySerializerCachingTests(TestCase):
    """Integration-level: does `HistorySerializer.serialize()` actually
    reuse what an earlier call computed."""

    def setUp(self) -> None:
        cache.clear()
        self.owner = _user('cache-integ@example.com')
        self.convo, self.run = _channel(_project(self.owner))

    def test_reuses_a_message_already_serialized_on_an_earlier_call(self) -> None:
        message = _say(self.convo, self.owner, 'original text')
        first = HistorySerializer(self.convo, self.run).serialize()
        self.assertIn('original text', _texts(first))

        _set_text(message, "mutated behind the cache's back")
        second = HistorySerializer(self.convo, self.run).serialize()

        self.assertIn('original text', _texts(second))
        self.assertNotIn("mutated behind the cache's back", _texts(second))

    def test_only_processes_messages_new_since_the_last_call(self) -> None:
        message = _say(self.convo, self.owner, 'first')
        HistorySerializer(self.convo, self.run).serialize()
        _set_text(message, 'should stay hidden')
        _say(self.convo, self.owner, 'second')

        rendered = _texts(HistorySerializer(self.convo, self.run).serialize())

        self.assertIn('first', rendered)
        self.assertIn('second', rendered)
        self.assertNotIn('should stay hidden', rendered)

    def test_explicit_invalidate_forces_a_fresh_read(self) -> None:
        message = _say(self.convo, self.owner, 'stale once invalidated')
        HistorySerializer(self.convo, self.run).serialize()
        _set_text(message, 'fresh after invalidation')

        SerializedEntryCache.invalidate(self.convo.pk)
        rendered = _texts(HistorySerializer(self.convo, self.run).serialize())

        self.assertIn('fresh after invalidation', rendered)
        self.assertNotIn('stale once invalidated', rendered)

    def test_keeps_each_viewers_serialized_form_independent(self) -> None:
        """Two agents in the same channel share nothing just because
        they share a conversation — each viewer's demotion decision
        (`role: 'assistant'` for its own turn, demoted `'user'` for
        anyone else's) has to hold under caching exactly as it did
        before."""
        other_run = AgentRun.objects.create(
            conversation=self.convo, agent_slug='adaeze',
        )
        Message.objects.create(
            conversation=self.convo, role=MessageRole.ASSISTANT,
            produced_by_run=self.run,
            content_blocks=[{'type': 'text', 'text': 'naledi speaking'}],
        )

        mine = HistorySerializer(self.convo, self.run).serialize()
        theirs = HistorySerializer(self.convo, other_run).serialize()

        self.assertEqual(mine[-1]['role'], 'assistant')
        self.assertEqual(theirs[-1]['role'], 'user')

    def test_should_not_replay_what_was_kept_for_another_vendors_files_or_a_model_of_another_shape(self) -> None:
        """A file id from one vendor's store fails every turn sent to
        another, so what was kept for one is never replayed to the other."""
        message = _say(self.convo, self.owner, 'kept for anthropic')
        HistorySerializer(self.convo, self.run).serialize(files=AnthropicFileStore(client=MagicMock()))

        _set_text(message, 'read again for deepseek')
        for_deepseek = HistorySerializer(self.convo, self.run).serialize(files=DeepSeekFileStore(client=MagicMock()))
        _set_text(message, 'read again for a model without vision')
        without_vision = HistorySerializer(self.convo, self.run).serialize(
            media=False, files=DeepSeekFileStore(client=MagicMock()),
        )

        self.assertIn('read again for deepseek', _texts(for_deepseek))
        self.assertIn('read again for a model without vision', _texts(without_vision))

    def test_cold_start_and_cached_reads_produce_the_same_result(self) -> None:
        """The cache is a performance path, not a second source of
        truth — a conversation only ever read once must come out
        identical to one read, then read again from cache."""
        for i in range(5):
            _say(self.convo, self.owner, f'message {i}')

        once = HistorySerializer(self.convo, self.run).serialize()
        twice = HistorySerializer(self.convo, self.run).serialize()

        self.assertEqual(once, twice)

    def test_logs_a_miss_then_a_hit_with_reuse_counts(self) -> None:
        """The observability line this whole cache is otherwise opaque
        without — proves it actually reports what happened, not just
        that it fires."""
        for i in range(3):
            _say(self.convo, self.owner, f'message {i}')
        logger_name = 'apps.ai.framework.runner.history_serializer.serializer'

        with self.assertLogs(logger_name, level='DEBUG') as cold:
            HistorySerializer(self.convo, self.run).serialize()
        self.assertEqual(len(cold.output), 1)
        self.assertIn('history cache miss', cold.output[0])
        self.assertIn('reused=0', cold.output[0])
        self.assertIn('fresh=3', cold.output[0])
        self.assertIn('total=3', cold.output[0])

        _say(self.convo, self.owner, 'message 3')
        with self.assertLogs(logger_name, level='DEBUG') as warm:
            HistorySerializer(self.convo, self.run).serialize()
        self.assertEqual(len(warm.output), 1)
        self.assertIn('history cache hit', warm.output[0])
        self.assertIn('reused=3', warm.output[0])
        self.assertIn('fresh=1', warm.output[0])
        self.assertIn('total=4', warm.output[0])


class EditInvalidatesCacheTests(TestCase):
    """`AgentService.edit_human_message` mutates `content_blocks`
    directly, so unlike a plain append it has to bump the cache
    generation or the pre-edit text would be replayed to the model
    forever."""

    def setUp(self) -> None:
        cache.clear()
        self.sender = _user('edit-sender@example.com')
        self.other = _user('edit-other@example.com')
        project = _project(self.sender)
        self.convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=project,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.sender,
            role_in_convo=ParticipantRole.OWNER,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.other,
        )
        # No agent participant — `edit_human_message` only allows edits
        # in a conversation with none. This run exists purely as
        # `HistorySerializer`'s viewer key, same as any agent reading a
        # DM's history would use.
        self.run = AgentRun.objects.create(
            conversation=self.convo, agent_slug='naledi',
        )
        self.message = _say(self.convo, self.sender, 'typo hree')

    def test_edit_invalidates_the_cached_entry(self) -> None:
        first = HistorySerializer(self.convo, self.run).serialize()
        self.assertIn('typo hree', _texts(first))

        with self.captureOnCommitCallbacks(execute=True):
            AgentService(extraction=MagicMock()).edit_human_message(
                user=self.sender, conversation_id=str(self.convo.pk),
                message_id=str(self.message.pk), content='fixed now',
            )

        second = HistorySerializer(self.convo, self.run).serialize()
        self.assertIn('fixed now', _texts(second))
        self.assertNotIn('typo hree', _texts(second))


class AttachmentInvalidatesCacheTests(TestCase):
    """A fresh attachment competes for `AttachmentInflater`'s newest-
    first budget against every other attachment in the conversation —
    it can change what an OLDER message's cached entry should contain,
    not just add a new one. So unlike a plain text append, it has to
    bump the cache generation too."""

    def setUp(self) -> None:
        cache.clear()
        self.sender = _user('upload-sender@example.com')
        self.other = _user('upload-other@example.com')
        project = _project(self.sender)
        self.convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=project,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.sender,
            role_in_convo=ParticipantRole.OWNER,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.other,
        )
        self.run = AgentRun.objects.create(
            conversation=self.convo, agent_slug='naledi',
        )

    def test_a_new_upload_can_push_an_older_files_cached_body_out_of_budget(
        self,
    ) -> None:
        """Not just "a new message appears" — the OLDER file's cached
        entry has to be recomputed, not merely left alone and extended
        past. Three files exactly fill `AttachmentInflater`'s total
        text budget, so the oldest is still fully inlined; a fourth,
        newer file then has nothing left to give it. Without the
        invalidation hook, the cache would keep serving the oldest
        file's body long after the fresh budget says it shouldn't."""
        per_file = AttachmentInflater.MAX_FILE_TEXT_BYTES

        def _upload(name: str) -> None:
            AgentService(extraction=MagicMock()).send_message(
                user=self.sender, conversation_id=str(self.convo.pk),
                content=f'sharing {name}',
                attachments=[
                    SimpleUploadedFile(name, b'x' * per_file, 'text/markdown'),
                ],
            )

        with patch.object(
            AttachmentContent, 'read_bytes',
            side_effect=lambda a, limit: b'x' * min(limit, per_file),
        ):
            _upload('a.md')
            _upload('b.md')
            _upload('c.md')
            first = HistorySerializer(self.convo, self.run).serialize()
            self.assertIn('<file name="a.md">', _texts(first))

            _upload('d.md')
            second = HistorySerializer(self.convo, self.run).serialize()

        self.assertIn('[attached file: a.md', _texts(second))
        self.assertNotIn('<file name="a.md">', _texts(second))
