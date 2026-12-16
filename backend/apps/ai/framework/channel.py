from __future__ import annotations

from enum import Enum


class Channel(str, Enum):
    """The medium an agent is talking through.

    `CHAT` is text DMs (Anthropic provider, full message replay,
    every registered tool available). `VOICE` is the OpenAI Realtime
    bridge (no `Conversation` row, history summarised into prompt
    blocks, voice-safe tool subset only)."""

    CHAT = 'chat'
    VOICE = 'voice'
