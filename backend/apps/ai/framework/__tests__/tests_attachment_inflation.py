"""Regression tests for attachment inflation.

An image plus a long markdown file used to kill a conversation for
good, in two independent ways.

The file's body was persisted into `Message.content_blocks`, so the
client rendered a whole markdown file as the user's own chat bubble and
the model was re-sent it on every later turn.

The image was emitted as an `image` block regardless of what the
receiving model could read. `supports_vision` was declared on every
model in the catalog and consulted by nothing, and the configured
default provider (DeepSeek) is text-only — so the block 400'd, and
because attachments are re-inflated on every serialization it 400'd on
every subsequent message for the life of the conversation.

This module locks down both halves, plus the budget that keeps a large
attachment from being re-sent at full cost forever.
"""

from __future__ import annotations

from typing import Any
from unittest.mock import MagicMock, patch

from django.test import SimpleTestCase, TestCase

from apps.ai.framework.models.providers import AnthropicFileStore, DeepSeekFileStore
from apps.ai.framework.runner import AttachmentInflater, HistorySerializer
from apps.ai.framework.runner.agent_runner import _carries_media
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    Message,
    MessageAttachment,
    MessageRole,
)
from apps.ai.services.agent_service import AgentService
from apps.ai.utils import AttachmentContent
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _seed_dm() -> tuple[Conversation, AgentRun, CustomUser]:
    user = CustomUser.objects.create_user(
        email='attach@example.com', password='x', first_name='T',
    )
    project = Project.objects.create(
        user=user, name='Attachments', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project, topic='Review this',
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    return convo, run, user


def _post(
    convo: Conversation,
    user: CustomUser,
    *,
    text: str = 'Take a look',
) -> Message:
    return Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': text}] if text else [],
        sender_user=user,
    )


def _attach(
    message: Message,
    *,
    name: str,
    content_type: str,
    size: int,
) -> MessageAttachment:
    return MessageAttachment.objects.create(
        message=message,
        file=f'chat-attachments/{message.conversation_id}/{name}',
        original_name=name,
        content_type=content_type,
        size=size,
    )


class _StubFileStore:
    """Stands in for the Files API. `file_id` of `''` is the
    can't-upload case that drives the inline fallback."""

    FILE_ID_FIELD = 'anthropic_file_id'

    def __init__(self, file_id: str = '') -> None:
        self.file_id = file_id
        self.calls: list[Any] = []

    def ensure_uploaded(self, attachment) -> str:
        self.calls.append(attachment.pk)
        return self.file_id


def _serialize(
    convo: Conversation,
    run: AgentRun,
    *,
    file_store: Any = None,
    media: bool = True,
    files: Any = None,
) -> list[dict]:
    """Serialize without touching the real Files API — every test here
    is about block shaping, not upload plumbing."""
    inflater = AttachmentInflater(file_store or _StubFileStore())
    return HistorySerializer(convo, run, inflater=inflater).serialize(
        media=media, files=files,
    )


def _texts(serialized: list[dict]) -> list[str]:
    return [
        b['text'] for e in serialized for b in e['content']
        if isinstance(b, dict) and b.get('type') == 'text'
    ]


def _blocks_of_type(serialized: list[dict], block_type: str) -> list[dict]:
    return [
        b for e in serialized for b in e['content']
        if isinstance(b, dict) and b.get('type') == block_type
    ]


class UserTurnPersistenceTests(TestCase):
    """What lands in the DB is what the client renders. A file body
    must never get in there."""

    def test_should_persist_only_the_typed_text(self) -> None:
        blocks = AgentService._build_user_content_blocks('Take a look')
        self.assertEqual(blocks, [{'type': 'text', 'text': 'Take a look'}])

    def test_should_persist_nothing_for_an_attachment_only_turn(self) -> None:
        self.assertEqual(AgentService._build_user_content_blocks(''), [])


class TextAttachmentInflationTests(TestCase):
    def test_should_inline_the_body_for_the_model(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(message, name='notes.md', content_type='text/markdown', size=11)

        with patch.object(
            AttachmentContent, 'read_bytes', return_value=b'# Spec\nBody',
        ):
            serialized = _serialize(convo, run)

        self.assertTrue(
            any('<file name="notes.md">' in t and '# Spec' in t
                for t in _texts(serialized)),
        )

    def test_should_truncate_a_body_past_the_per_file_cap(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        oversized = AttachmentInflater.MAX_FILE_TEXT_BYTES * 4
        _attach(
            message, name='huge.md', content_type='text/markdown',
            size=oversized,
        )

        with patch.object(
            AttachmentContent, 'read_bytes',
            side_effect=lambda a, limit: b'x' * limit,
        ):
            serialized = _serialize(convo, run)

        body = next(t for t in _texts(serialized) if 'huge.md' in t)
        self.assertIn('[truncated', body)
        # The whole serialized turn stays far below what the original
        # file would have cost.
        self.assertLess(len(body), oversized)

    def test_should_give_the_newest_file_the_remaining_budget(self) -> None:
        convo, run, user = _seed_dm()
        per_file = AttachmentInflater.MAX_FILE_TEXT_BYTES
        # Enough files to exhaust the total budget several times over.
        count = (AttachmentInflater.MAX_TOTAL_TEXT_BYTES // per_file) + 3
        for i in range(count):
            message = _post(convo, user, text=f'turn {i}')
            _attach(
                message, name=f'file-{i}.md', content_type='text/markdown',
                size=per_file,
            )

        with patch.object(
            AttachmentContent, 'read_bytes',
            side_effect=lambda a, limit: b'x' * limit,
        ):
            serialized = _serialize(convo, run)

        texts = _texts(serialized)
        newest = f'file-{count - 1}.md'
        oldest = 'file-0.md'
        self.assertTrue(
            any(f'<file name="{newest}">' in t for t in texts),
            'the file the user just shared must be the one that is read',
        )
        self.assertTrue(
            any(f'[attached file: {oldest}' in t for t in texts),
            'an out-of-budget file still has to be named for the model',
        )
        self.assertFalse(
            any(f'<file name="{oldest}">' in t for t in texts),
        )


class ImageAttachmentInflationTests(TestCase):
    def test_should_send_an_image_by_the_receiving_providers_own_file_id(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(message, name='screenshot.png', content_type='image/png', size=8)
        anthropic, deepseek = _StubFileStore('file_abc123'), _StubFileStore('file-api-ds')

        serialized = _serialize(convo, run, file_store=anthropic, files=deepseek)

        images = _blocks_of_type(serialized, 'image')
        self.assertEqual(images[0]['source'], {'type': 'file', 'file_id': 'file-api-ds'})
        self.assertEqual(anthropic.calls, [])

    def test_should_send_an_image_by_file_reference(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(
            message, name='screenshot.png', content_type='image/png', size=8,
        )

        serialized = _serialize(
            convo, run, file_store=_StubFileStore('file_abc123'),
        )

        images = _blocks_of_type(serialized, 'image')
        self.assertEqual(len(images), 1)
        self.assertEqual(
            images[0]['source'], {'type': 'file', 'file_id': 'file_abc123'},
        )

    def test_should_fall_back_to_base64_when_upload_is_unavailable(
        self,
    ) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(
            message, name='screenshot.png', content_type='image/png', size=8,
        )

        with patch.object(
            AttachmentContent, 'read_bytes', return_value=b'\x89PNG\r\n\x1a\n',
        ):
            serialized = _serialize(convo, run)

        images = _blocks_of_type(serialized, 'image')
        self.assertEqual(len(images), 1)
        source = images[0]['source']
        self.assertEqual(source['type'], 'base64')
        self.assertEqual(source['media_type'], 'image/png')
        self.assertNotIn('url', source)

    def test_should_reference_a_media_type_the_api_rejects(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(message, name='shot.avif', content_type='image/avif', size=8)

        with patch.object(
            AttachmentContent, 'read_bytes', return_value=b'\x00\x00',
        ):
            serialized = _serialize(convo, run)

        self.assertEqual(_blocks_of_type(serialized, 'image'), [])
        self.assertTrue(
            any('[attached file: shot.avif' in t for t in _texts(serialized)),
        )

    def test_should_reference_an_image_past_the_size_cap(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(
            message, name='huge.png', content_type='image/png',
            size=AttachmentInflater.MAX_IMAGE_BYTES + 1,
        )

        serialized = _serialize(convo, run)

        self.assertEqual(_blocks_of_type(serialized, 'image'), [])
        self.assertTrue(
            any('huge.png' in t and 'too large' in t
                for t in _texts(serialized)),
        )

    def test_should_reference_an_image_that_cannot_be_read(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(message, name='gone.png', content_type='image/png', size=8)

        with patch.object(AttachmentContent, 'read_bytes', return_value=None):
            serialized = _serialize(convo, run)

        self.assertEqual(_blocks_of_type(serialized, 'image'), [])
        self.assertTrue(
            any('gone.png' in t and 'could not be read' in t
                for t in _texts(serialized)),
        )


class TextOnlyModelTests(TestCase):
    """DeepSeek is the configured default provider and declares
    `supports_vision=False`. An image block sent there is a 400, and
    because attachments are re-inflated on every turn that 400 repeats
    for the life of the conversation."""

    def test_should_not_send_an_image_to_a_text_only_model(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(
            message, name='screenshot.png', content_type='image/png', size=8,
        )
        store = _StubFileStore('file_abc123')

        serialized = _serialize(convo, run, file_store=store, media=False)

        self.assertEqual(_blocks_of_type(serialized, 'image'), [])
        self.assertTrue(
            any('[attached file: screenshot.png' in t
                for t in _texts(serialized)),
            'the model still has to know a file was shared',
        )
        self.assertEqual(
            store.calls, [], 'no point uploading what we will not send',
        )

    def test_should_not_send_a_pdf_to_a_text_only_model(self) -> None:
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(
            message, name='brief.pdf', content_type='application/pdf', size=8,
        )

        serialized = _serialize(convo, run, media=False)

        self.assertEqual(_blocks_of_type(serialized, 'document'), [])
        self.assertTrue(
            any('[attached file: brief.pdf' in t for t in _texts(serialized)),
        )

    def test_should_still_inline_text_files_for_a_text_only_model(
        self,
    ) -> None:
        """Only media is withheld — a markdown file is text, and text
        is exactly what these models read."""
        convo, run, user = _seed_dm()
        message = _post(convo, user)
        _attach(message, name='notes.md', content_type='text/markdown', size=11)

        with patch.object(
            AttachmentContent, 'read_bytes', return_value=b'# Spec\nBody',
        ):
            serialized = _serialize(convo, run, media=False)

        self.assertTrue(
            any('<file name="notes.md">' in t and '# Spec' in t
                for t in _texts(serialized)),
        )


class DeepSeekFileStoreTests(TestCase):
    def test_should_keep_deepseeks_file_id_apart_from_anthropics(self) -> None:
        convo, _, user = _seed_dm()
        attachment = _attach(_post(convo, user), name='shot.png', content_type='image/png', size=8)
        client = MagicMock()
        client.beta.files.upload.return_value = MagicMock(id='file-api-ds')

        with patch.object(type(attachment.file), 'open', return_value=MagicMock()):
            DeepSeekFileStore(client).ensure_uploaded(attachment)

        attachment.refresh_from_db()
        self.assertEqual((attachment.deepseek_file_id, attachment.anthropic_file_id), ('file-api-ds', ''))


class AnthropicFileStoreTests(TestCase):
    """The upload happens once per attachment, ever — not once per
    turn, and not once per tool-loop iteration."""

    @staticmethod
    def _client(file_id: str = 'file_xyz') -> MagicMock:
        client = MagicMock()
        client.beta.files.upload.return_value = MagicMock(id=file_id)
        return client

    def test_should_upload_and_persist_the_file_id(self) -> None:
        convo, _, user = _seed_dm()
        attachment = _attach(
            _post(convo, user), name='shot.png',
            content_type='image/png', size=8,
        )
        client = self._client()

        with patch.object(
            AttachmentContent, 'read_bytes', return_value=b'\x89PNG',
        ), patch.object(type(attachment.file), 'open', return_value=MagicMock()):
            file_id = AnthropicFileStore(client).ensure_uploaded(attachment)

        self.assertEqual(file_id, 'file_xyz')
        attachment.refresh_from_db()
        self.assertEqual(attachment.anthropic_file_id, 'file_xyz')

    def test_should_reuse_a_persisted_id_without_uploading_again(self) -> None:
        convo, _, user = _seed_dm()
        attachment = _attach(
            _post(convo, user), name='shot.png',
            content_type='image/png', size=8,
        )
        attachment.anthropic_file_id = 'file_already'
        attachment.save(update_fields=['anthropic_file_id'])
        client = self._client()

        file_id = AnthropicFileStore(client).ensure_uploaded(attachment)

        self.assertEqual(file_id, 'file_already')
        client.beta.files.upload.assert_not_called()

    def test_should_return_empty_when_the_upload_raises(self) -> None:
        convo, _, user = _seed_dm()
        attachment = _attach(
            _post(convo, user), name='shot.png',
            content_type='image/png', size=8,
        )
        client = MagicMock()
        client.beta.files.upload.side_effect = RuntimeError('files down')

        with patch.object(type(attachment.file), 'open', return_value=MagicMock()):
            file_id = AnthropicFileStore(client).ensure_uploaded(attachment)

        self.assertEqual(file_id, '')
        attachment.refresh_from_db()
        self.assertEqual(attachment.anthropic_file_id, '')

    def test_should_not_upload_an_attachment_past_the_ceiling(self) -> None:
        convo, _, user = _seed_dm()
        attachment = _attach(
            _post(convo, user), name='huge.pdf',
            content_type='application/pdf',
            size=AnthropicFileStore.MAX_UPLOAD_BYTES + 1,
        )
        client = self._client()

        self.assertEqual(
            AnthropicFileStore(client).ensure_uploaded(attachment), '',
        )
        client.beta.files.upload.assert_not_called()


class LegacyOversizedBlockTests(TestCase):
    """Rows written before bodies moved out of `content_blocks` are
    still in the DB. Left alone they keep the conversation over its
    per-turn token ceiling, so it never answers again."""

    def test_should_truncate_an_oversized_persisted_text_block(self) -> None:
        convo, run, user = _seed_dm()
        body = 'x' * (HistorySerializer.MAX_TEXT_BLOCK_CHARS * 3)
        Message.objects.create(
            conversation=convo,
            role=MessageRole.USER,
            content_blocks=[
                {'type': 'text', 'text': f'<file name="old.md">\n{body}\n</file>'},
            ],
            sender_user=user,
        )

        serialized = _serialize(convo, run)

        text = _texts(serialized)[0]
        self.assertIn('[truncated', text)
        self.assertLess(len(text), len(body))

    def test_should_leave_an_ordinary_message_untouched(self) -> None:
        convo, run, user = _seed_dm()
        _post(convo, user, text='Just a normal question.')

        serialized = _serialize(convo, run)

        self.assertEqual(_texts(serialized), ['Just a normal question.'])


class MediaCapabilityGateTests(SimpleTestCase):
    """Media is only worth preparing when the model can read it *and*
    the provider forwards it. Either half missing and the block is
    wasted at best, a poisoned history at worst."""

    class _Provider:
        def __init__(self, carries: bool) -> None:
            self.carries_media_blocks = carries

    @staticmethod
    def _model(supports_vision: bool):
        from apps.ai.framework.models.base import AIModel, ChatProfile

        return AIModel(
            id='m', display_name='M', vendor='v',
            chat=ChatProfile(
                context_window=1, supports_vision=supports_vision,
            ),
        )

    def test_should_carry_media_when_both_halves_agree(self) -> None:
        self.assertTrue(
            _carries_media(self._model(True), self._Provider(True)),
        )

    def test_should_withhold_when_the_model_is_text_only(self) -> None:
        self.assertFalse(
            _carries_media(self._model(False), self._Provider(True)),
        )

    def test_should_withhold_when_the_provider_drops_media(self) -> None:
        self.assertFalse(
            _carries_media(self._model(True), self._Provider(False)),
        )

    def test_should_withhold_for_a_model_with_no_chat_profile(self) -> None:
        from apps.ai.framework.models.base import AIModel

        realtime_only = AIModel(id='r', display_name='R', vendor='v')
        self.assertFalse(
            _carries_media(realtime_only, self._Provider(True)),
        )


class CatalogCapabilityTests(SimpleTestCase):
    """`supports_vision` now decides whether an attachment is sent as a
    real block, so these values are behaviour, not documentation."""

    def test_anthropic_chat_models_should_declare_vision(self) -> None:
        from apps.ai.framework.models.catalog.anthropic import (
            CLAUDE_HAIKU_45, CLAUDE_OPUS_47, CLAUDE_SONNET_46,
        )

        for model in (CLAUDE_SONNET_46, CLAUDE_OPUS_47, CLAUDE_HAIKU_45):
            with self.subTest(model=model.id):
                self.assertTrue(model.chat.supports_vision)

    def test_deepseek_flash_should_declare_vision_and_pro_should_not(self) -> None:
        from apps.ai.framework.models.catalog.deepseek import (
            DEEPSEEK_FLASH, DEEPSEEK_V4_PRO,
        )

        self.assertTrue(DEEPSEEK_FLASH.chat.supports_vision)
        self.assertFalse(DEEPSEEK_V4_PRO.chat.supports_vision)

    def test_should_resolve_deepseeks_earlier_flash_names(self) -> None:
        from apps.ai.framework.models.registry import get_model

        for old in ('deepseek-v4-flash', 'deepseek-chat'):
            with self.subTest(old=old):
                self.assertEqual(get_model(old).id, 'deepseek-flash')
