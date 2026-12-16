"""`Buffer` — taking bytes off the front of a growing buffer, copying them once."""
from __future__ import annotations

__all__ = ['Buffer']


class Buffer:
    @staticmethod
    def take(buffer: bytearray, size: int, start: int = 0) -> bytes:
        """`buffer[start:start + size]` as bytes, removed with everything
        before it. Through a view, so the part is copied once, not twice."""
        with memoryview(buffer) as view:
            part = bytes(view[start:start + size])
        del buffer[:start + size]
        return part
