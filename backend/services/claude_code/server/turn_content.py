"""`TurnContent` — what one message to the agent says: its text, or its text with the pictures sent with it.

A message with pictures is content blocks: its text, then each picture by the link the model fetches it from. One
without is its text, as the CLI has always been sent it.
"""
from __future__ import annotations

from typing import Any, AsyncIterator, Union

__all__ = ['Content', 'TurnContent']

Content = Union[str, list[dict[str, Any]]]


class TurnContent:
    @staticmethod
    def of(text: str, picture_links: list[str]) -> Content:
        if not picture_links:
            return text
        return [
            {'type': 'text', 'text': text},
            *({'type': 'image', 'source': {'type': 'url', 'url': link}} for link in picture_links),
        ]

    @classmethod
    def joined(cls, contents: list[Content]) -> Content:
        """Messages written while the agent worked, as one."""
        if all(isinstance(content, str) for content in contents):
            return '\n\n'.join(contents)
        return [block for content in contents for block in cls._blocks(content)]

    @staticmethod
    def text_of(content: Content) -> str:
        """What the message says in words, its pictures left out."""
        if isinstance(content, str):
            return content
        return '\n\n'.join(block['text'] for block in content if block.get('type') == 'text' and block.get('text'))

    @staticmethod
    def turn(content: Content) -> dict[str, Any]:
        return {
            'type': 'user',
            'message': {'role': 'user', 'content': content},
            'parent_tool_use_id': None,
            'session_id': 'default',
        }

    @classmethod
    def prompt(cls, content: Content) -> str | AsyncIterator[dict[str, Any]]:
        """As the SDK takes a prompt: text as it is, blocks as a stream of the one turn."""
        return content if isinstance(content, str) else cls._one(content)

    @classmethod
    async def _one(cls, content: Content) -> AsyncIterator[dict[str, Any]]:
        yield cls.turn(content)

    @staticmethod
    def _blocks(content: Content) -> list[dict[str, Any]]:
        return [{'type': 'text', 'text': content}] if isinstance(content, str) else content
