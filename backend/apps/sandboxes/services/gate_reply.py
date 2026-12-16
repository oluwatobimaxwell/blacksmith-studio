"""`GateReply` — what a gate answers a sandbox with."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import AsyncIterator, Iterator

__all__ = ['GateReply']


@dataclass
class GateReply:
    status: int
    headers: dict[str, str] = field(default_factory=dict)
    #: Bytes for an answer made here; an iterator for one relayed as it
    #: arrives, async where the gate is.
    body: Iterator[bytes] | AsyncIterator[bytes] | bytes = b''

    @classmethod
    def said(cls, status: int, text: str) -> 'GateReply':
        """A refusal, in words the sandbox's tool will print."""
        return cls(status=status, headers={'content-type': 'text/plain; charset=utf-8'}, body=f'{text}\n'.encode())
