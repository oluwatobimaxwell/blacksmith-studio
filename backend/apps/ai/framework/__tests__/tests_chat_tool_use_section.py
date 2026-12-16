"""Tests for `ChatToolUseSection` — the chat-only "signal before
tool call" guidance, mirror of the voice equivalent."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.framework.channel import Channel
from apps.ai.framework.context import AgentContext
from apps.ai.framework.prompt_sections.chat import ChatToolUseSection


class ChatToolUseSectionTests(SimpleTestCase):
    def test_renders_only_on_chat(self) -> None:
        section = ChatToolUseSection()
        # Voice path has its own equivalent inside `VoiceFloor`; this
        # section must NOT also fire there or we'd double-instruct.
        voice_ctx = AgentContext(user=None, project=None, channel=Channel.VOICE)
        self.assertEqual(section.render(voice_ctx), '')

    def test_includes_signal_first_guidance(self) -> None:
        section = ChatToolUseSection()
        chat_ctx = AgentContext(user=None, project=None, channel=Channel.CHAT)
        rendered = section.render(chat_ctx)
        self.assertIn('USING TOOLS', rendered)
        # Concrete example so the model has a template, not just an
        # abstract rule.
        self.assertIn('let me pull that up', rendered)
        # Anti-pattern explicitly named — don't paste the tool name
        # / args.
        self.assertIn('tool name', rendered.lower())
