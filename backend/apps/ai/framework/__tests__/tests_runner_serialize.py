"""Regression tests for `HistorySerializer`.

The Anthropic API rejects `tool_use` blocks in any non-assistant
message. When a multi-agent channel surfaces another agent's turn
to the current run, that turn is demoted to `role: 'user'` — we
strip the tool-protocol blocks so the demoted message stays legal.
This module locks that behaviour down.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import TestCase

from apps.ai.framework.runner import HistorySerializer
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    Message,
    MessageRole,
)
from apps.projects.models import (
    Archetype, Project, SetupPath, Specialization,
)
from apps.users.models import CustomUser


def _build_serializer_for(*, viewer_slug: str = 'naledi'):
    user = CustomUser.objects.create_user(
        email=f'runner-{viewer_slug}@example.com', password='x', first_name='T',
    )
    project = Project.objects.create(
        user=user, name='Multi-agent channel', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Planning',
    )
    other_run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    viewer_run = AgentRun.objects.create(conversation=convo, agent_slug=viewer_slug)

    # The EM's assistant turn carrying a tool_use block from her own
    # tool dispatch. Sending this through to Anthropic in a `user`
    # role message would crash the call — that's the regression.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.ASSISTANT,
        content_blocks=[
            {'type': 'text', 'text': 'Reading sprint state.'},
            {
                'type': 'tool_use',
                'id': 'toolu_abc',
                'name': 'read_active_sprint',
                'input': {},
            },
        ],
        produced_by_run=other_run,
    )
    # The EM's own tool_result that followed her tool_use. Persisted
    # as a user-role message but `produced_by_run` points at her run.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[
            {
                'type': 'tool_result',
                'tool_use_id': 'toolu_abc',
                'content': '{"ok": true, "sprint": null}',
            },
        ],
        produced_by_run=other_run,
    )
    # An actual human turn — must survive.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[
            {'type': 'text', 'text': 'Naledi, what tasks should we line up?'},
        ],
        sender_user=user,
    )

    return HistorySerializer(convo, viewer_run), convo


class SerializeHistoryStripsCrossAgentToolBlocksTests(TestCase):
    def test_strips_tool_use_from_other_agents_demoted_assistant_turn(self) -> None:
        serializer, _ = _build_serializer_for(viewer_slug='naledi')
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()

        # Every block sent to Anthropic must be safe in its role.
        for entry in serialized:
            for block in entry['content']:
                if entry['role'] == 'user':
                    assert block.get('type') != 'tool_use', (
                        'tool_use leaked into a user-role message'
                    )
                    assert block.get('type') != 'tool_result', (
                        'tool_result from another agent leaked through'
                    )

    def test_keeps_text_content_from_other_agents_turn(self) -> None:
        serializer, _ = _build_serializer_for(viewer_slug='naledi')
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        text_blocks = [
            b for entry in serialized for b in entry['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        texts = [b['text'] for b in text_blocks]
        # The EM's narration survives the strip; the user's question
        # still lands. Group conversations prefix each turn with the
        # author ("[Adaeze]: …", "[T (user #N)]: …") so match on
        # substring rather than exact equality.
        self.assertTrue(any('Reading sprint state.' in t for t in texts))
        self.assertTrue(
            any('Naledi, what tasks should we line up?' in t for t in texts),
        )

    def test_drops_messages_that_become_empty_after_stripping(self) -> None:
        # The EM's tool_result-only user message has no text; after
        # stripping it should be omitted entirely (the sanitiser
        # already drops empty content lists).
        serializer, _ = _build_serializer_for(viewer_slug='naledi')
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        for entry in serialized:
            self.assertTrue(entry['content'], 'empty message slipped through')


def _build_serializer_with_thinking_block_from_other_agent():
    """Build a conversation where another agent's prior assistant turn
    included an extended-thinking `thinking` block alongside its text.
    A downstream router (`needs_clarification` → founder handoff) hands
    that history to a fresh viewer run — the thinking block must be
    stripped, not demoted onto the user-role message, or Anthropic
    rejects the call with 400."""
    user = CustomUser.objects.create_user(
        email='thinking@example.com', password='x', first_name='T',
    )
    project = Project.objects.create(
        user=user, name='Routing handoff', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Sprint',
    )
    other_run = AgentRun.objects.create(conversation=convo, agent_slug='maya')
    viewer_run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')

    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'Where are we on auth?'}],
        sender_user=user,
    )
    # Maya's assistant turn includes a `thinking` block (extended-
    # thinking output) and a `redacted_thinking` block alongside the
    # final text. Anthropic returns 400 if either lands under role
    # `user` in the next outbound call.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.ASSISTANT,
        content_blocks=[
            {'type': 'thinking', 'thinking': 'I need to check the spec…'},
            {'type': 'redacted_thinking', 'data': 'opaque-bytes'},
            {'type': 'text', 'text': 'Auth ships Friday.'},
        ],
        produced_by_run=other_run,
    )
    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[
            {'type': 'text', 'text': 'Adaeze, what should I do?'},
        ],
        sender_user=user,
    )
    return HistorySerializer(convo, viewer_run)


class SerializeHistoryStripsAssistantOnlyBlocksTests(TestCase):
    def test_strips_thinking_and_redacted_thinking_from_demoted_assistant(self) -> None:
        serializer = _build_serializer_with_thinking_block_from_other_agent()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        for entry in serialized:
            if entry['role'] != 'user':
                continue
            for block in entry['content']:
                btype = block.get('type') if isinstance(block, dict) else None
                self.assertNotIn(
                    btype,
                    {'thinking', 'redacted_thinking'},
                    'thinking-family block leaked into a user-role message',
                )

    def test_keeps_text_when_thinking_block_is_stripped(self) -> None:
        serializer = _build_serializer_with_thinking_block_from_other_agent()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        texts = [
            b['text']
            for entry in serialized
            for b in entry['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        # Maya's text survives the strip; the user's question still
        # lands. Group conversations prefix each turn with the author
        # so match on substring.
        self.assertTrue(any('Auth ships Friday.' in t for t in texts))
        self.assertTrue(any('Adaeze, what should I do?' in t for t in texts))


def _build_serializer_with_orphan_tool_use():
    """Build a conversation where the current run's last assistant
    turn left an orphaned `tool_use` block (e.g. a prior turn crashed
    after persisting the assistant message but before the tool_result
    was written). Then a new user message arrives."""
    user = CustomUser.objects.create_user(
        email='orphan@example.com', password='x', first_name='T',
    )
    project = Project.objects.create(
        user=user, name='Orphan', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Sprint',
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')

    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'Plan the sprint.'}],
        sender_user=user,
    )
    Message.objects.create(
        conversation=convo,
        role=MessageRole.ASSISTANT,
        content_blocks=[
            {'type': 'text', 'text': 'Reading sprint state.'},
            {
                'type': 'tool_use',
                'id': 'toolu_orphan_1',
                'name': 'read_active_sprint',
                'input': {},
            },
            {
                'type': 'tool_use',
                'id': 'toolu_orphan_2',
                'name': 'read_tasks',
                'input': {},
            },
        ],
        produced_by_run=run,
    )
    # NOTE: no tool_result message is persisted — the prior turn was
    # interrupted before writing it. The next user turn follows.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'Any update?'}],
        sender_user=user,
    )
    return HistorySerializer(convo, run)


class SerializeHistoryPairsOrphanToolUseTests(TestCase):
    def test_synthesises_tool_results_for_orphan_tool_use_ids(self) -> None:
        serializer = _build_serializer_with_orphan_tool_use()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()

        # Locate the assistant turn carrying the orphan tool_use blocks
        # and verify the message that immediately follows is a user
        # message containing matching tool_result blocks for every id.
        for idx, entry in enumerate(serialized):
            if entry['role'] != 'assistant':
                continue
            tool_use_ids = {
                b['id'] for b in entry['content']
                if isinstance(b, dict) and b.get('type') == 'tool_use'
            }
            if not tool_use_ids:
                continue
            self.assertLess(
                idx + 1, len(serialized),
                'orphan tool_use is the last message — no tool_result follows',
            )
            following = serialized[idx + 1]
            self.assertEqual(following['role'], 'user')
            paired = {
                b['tool_use_id'] for b in following['content']
                if isinstance(b, dict) and b.get('type') == 'tool_result'
            }
            self.assertEqual(tool_use_ids, tool_use_ids & paired)

    def test_preserves_role_alternation(self) -> None:
        serializer = _build_serializer_with_orphan_tool_use()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        roles = [e['role'] for e in serialized]
        for a, b in zip(roles, roles[1:]):
            self.assertNotEqual(
                a, b,
                f'consecutive {a!r} messages after orphan-pairing: {roles}',
            )

    def test_preserves_real_text_alongside_synthesised_tool_results(
        self,
    ) -> None:
        serializer = _build_serializer_with_orphan_tool_use()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        texts = [
            b['text'] for e in serialized for b in e['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        # Group conversation attribution prefixes user turns.
        self.assertTrue(any('Plan the sprint.' in t for t in texts))
        self.assertTrue(any('Any update?' in t for t in texts))


def _build_serializer_with_back_to_back_user_messages():
    """Simulate the failed-turn retry case: a previous user message
    was persisted, the provider call failed before any assistant
    response was written, then a second user message arrived. The
    raw history then has two adjacent user messages — Anthropic
    rejects that, so the serializer must collapse them."""
    user = CustomUser.objects.create_user(
        email='retry@example.com', password='x', first_name='R',
    )
    project = Project.objects.create(
        user=user, name='Retry', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Sprint',
    )
    run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')

    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'Draft me a sprint.'}],
        sender_user=user,
    )
    # No assistant reply landed — provider blew up with 529.
    Message.objects.create(
        conversation=convo,
        role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'You there?'}],
        sender_user=user,
    )
    return HistorySerializer(convo, run)


class SerializeHistoryCollapsesConsecutiveSameRoleTests(TestCase):
    def test_merges_two_adjacent_user_messages_into_one(self) -> None:
        serializer = _build_serializer_with_back_to_back_user_messages()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        roles = [e['role'] for e in serialized]
        # Strict alternation — no consecutive duplicates.
        for a, b in zip(roles, roles[1:]):
            self.assertNotEqual(
                a, b,
                f'consecutive {a!r} messages survived collapse: {roles}',
            )
        # Both user texts must survive the merge, in order. Group
        # conversation attribution prefixes each turn with the author,
        # so match on substring while asserting order.
        merged = serialized[-1]
        self.assertEqual(merged['role'], 'user')
        texts = [
            b['text'] for b in merged['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        self.assertEqual(len(texts), 2)
        self.assertIn('Draft me a sprint.', texts[0])
        self.assertIn('You there?', texts[1])

    def test_is_noop_when_history_already_alternates(self) -> None:
        # Build a clean alternating history and verify collapse does
        # not disturb it.
        clean = [
            {'role': 'user', 'content': [{'type': 'text', 'text': 'hi'}]},
            {'role': 'assistant', 'content': [{'type': 'text', 'text': 'hey'}]},
            {'role': 'user', 'content': [{'type': 'text', 'text': 'cool'}]},
        ]
        result = HistorySerializer._collapse_consecutive_same_role(clean)
        self.assertEqual(len(result), 3)
        self.assertEqual([e['role'] for e in result], ['user', 'assistant', 'user'])


def _seed_group_channel_with_two_humans():
    """Two distinct humans post in the same channel, then another
    agent chimes in. The viewer run belongs to a third agent."""
    tobi = CustomUser.objects.create_user(
        email='tobi@example.com', password='x',
        first_name='Tobi', last_name='Samuel',
    )
    olu = CustomUser.objects.create_user(
        email='oluwatobi@example.com', password='x',
        first_name='Oluwatobi', last_name='Maxwell',
    )
    project = Project.objects.create(
        user=tobi, name='Chan', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.CHANNEL, project=project, topic='Sprint',
    )
    other_run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')
    viewer_run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    Message.objects.create(
        conversation=convo, role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': "I don't have any tasks."}],
        sender_user=tobi,
    )
    Message.objects.create(
        conversation=convo, role=MessageRole.ASSISTANT,
        content_blocks=[{'type': 'text', 'text': 'Let me try from my end.'}],
        produced_by_run=other_run,
    )
    Message.objects.create(
        conversation=convo, role=MessageRole.USER,
        content_blocks=[
            {'type': 'text', 'text': 'How many tasks are left for me?'},
        ],
        sender_user=olu,
    )
    return HistorySerializer(convo, viewer_run), tobi, olu


def _seed_one_to_one_dm():
    """1:1 DM between a single human and the viewer agent. Attribution
    would be pointless — there's only one human. Verify the serializer
    leaves the text alone."""
    user = CustomUser.objects.create_user(
        email='dm@example.com', password='x', first_name='Ada',
    )
    project = Project.objects.create(
        user=user, name='DM', archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    viewer_run = AgentRun.objects.create(conversation=convo, agent_slug='adaeze')
    Message.objects.create(
        conversation=convo, role=MessageRole.USER,
        content_blocks=[{'type': 'text', 'text': 'Hey, can you help?'}],
        sender_user=user,
    )
    return HistorySerializer(convo, viewer_run)


class SerializeHistoryAttributesGroupSpeakersTests(TestCase):
    """When a conversation can hold more than one human, each turn
    gets prefixed with the author so the model reads distinct speakers.
    1:1 threads stay clean."""

    def test_attributes_each_human_turn_in_channel(self) -> None:
        serializer, tobi, olu = _seed_group_channel_with_two_humans()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        texts = [
            b['text'] for e in serialized for b in e['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        # Each human's line surfaces under their own name.
        self.assertTrue(
            any(f'Tobi Samuel (user #{tobi.pk})' in t and "I don't have any tasks." in t
                for t in texts),
        )
        self.assertTrue(
            any(f'Oluwatobi Maxwell (user #{olu.pk})' in t
                and 'How many tasks are left for me?' in t
                for t in texts),
        )

    def test_attributes_other_agents_with_persona_name(self) -> None:
        serializer, _, _ = _seed_group_channel_with_two_humans()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        texts = [
            b['text'] for e in serialized for b in e['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        # Naledi's chime-in surfaces with her name — the viewer (Adaeze)
        # needs to distinguish her voice from another agent's.
        self.assertTrue(
            any('Naledi' in t and 'Let me try from my end.' in t for t in texts),
        )

    def test_does_not_attribute_viewers_own_assistant_turn(self) -> None:
        # The viewer's own assistant history stays under `role:
        # 'assistant'`; the model already knows that's its voice. No
        # `[Adaeze]:` prefix needed.
        tobi = CustomUser.objects.create_user(
            email='v@example.com', password='x', first_name='V',
        )
        project = Project.objects.create(
            user=tobi, name='V', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=project, topic='Sprint',
        )
        viewer_run = AgentRun.objects.create(
            conversation=convo, agent_slug='adaeze',
        )
        Message.objects.create(
            conversation=convo, role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': 'Reading state.'}],
            produced_by_run=viewer_run,
        )
        serializer = HistorySerializer(convo, viewer_run)
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        assistant_texts = [
            b['text'] for e in serialized if e['role'] == 'assistant'
            for b in e['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        self.assertIn('Reading state.', assistant_texts)

    def test_does_not_attribute_in_one_to_one_dm(self) -> None:
        serializer = _seed_one_to_one_dm()
        with patch.object(
            HistorySerializer, '_inflate_user_blocks',
            side_effect=lambda m: list(m.content_blocks),
        ):
            serialized = serializer.serialize()
        texts = [
            b['text'] for e in serialized for b in e['content']
            if isinstance(b, dict) and b.get('type') == 'text'
        ]
        # Exact text — no prefix in 1:1 DMs.
        self.assertIn('Hey, can you help?', texts)


class SerializeKeepsToolResultFirstInGroupTests(TestCase):
    """In a channel, a tool_result turn from the viewer's OWN run must
    keep its tool_result blocks first. Attribution prefixes (added for
    multi-speaker channels) would push them behind a text block and
    Anthropic 400s: "tool_use ids without tool_result blocks immediately
    after"."""

    def _serializer(self) -> HistorySerializer:
        user = CustomUser.objects.create_user(
            email='tr-first@example.com', password='x', first_name='T',
        )
        project = Project.objects.create(
            user=user, name='Ch', archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )
        convo = Conversation.objects.create(
            kind=ConversationKind.CHANNEL, project=project, topic='Planning',
        )
        run = AgentRun.objects.create(conversation=convo, agent_slug='naledi')
        Message.objects.create(
            conversation=convo, role=MessageRole.USER, sender_user=user,
            content_blocks=[{'type': 'text', 'text': 'go'}],
        )
        Message.objects.create(
            conversation=convo, role=MessageRole.ASSISTANT, produced_by_run=run,
            content_blocks=[
                {'type': 'text', 'text': 'working'},
                {'type': 'tool_use', 'id': 'toolu_x', 'name': 'read', 'input': {}},
            ],
        )
        Message.objects.create(
            conversation=convo, role=MessageRole.USER, produced_by_run=run,
            content_blocks=[
                {'type': 'tool_result', 'tool_use_id': 'toolu_x', 'content': 'ok'},
            ],
        )
        return HistorySerializer(convo, run)

    def test_should_keep_tool_result_as_the_first_block(self) -> None:
        out = self._serializer().serialize()
        tr_msgs = [
            m for m in out
            if any(
                isinstance(b, dict) and b.get('type') == 'tool_result'
                for b in m['content']
            )
        ]
        self.assertTrue(tr_msgs, 'expected a tool_result turn in the output')
        for m in tr_msgs:
            self.assertEqual(m['content'][0].get('type'), 'tool_result')
