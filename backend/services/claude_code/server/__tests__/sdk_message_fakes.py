"""`SdkMessageFakes` — stand-ins for the SDK's messages, named as the SDK names them, which is all the events read."""

from __future__ import annotations

from typing import Any

__all__ = ['SdkMessageFakes']


class SdkMessageFakes:
    @staticmethod
    def assistant(text: str) -> Any:
        block = type('TextBlock', (), {'text': text})()
        return type('AssistantMessage', (), {'content': [block]})()

    @staticmethod
    def result(text: str, failed: bool = True) -> Any:
        return type('ResultMessage', (), {'result': text, 'is_error': failed})()
