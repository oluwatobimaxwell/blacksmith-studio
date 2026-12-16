"""`BodyReader` — a request body read in pieces, unzipped if it came zipped."""

from __future__ import annotations

import zlib
from typing import Callable, Iterator

__all__ = ['BodyReader']

CHUNK = 64 * 1024


class BodyReader:
    """Reads what git sent, as git meant it.

    git may gzip a request body. The gate has to read the front of a
    push to check it, so a zipped body is unzipped on the way through
    and forwarded plain.
    """

    def __init__(self, read: Callable[[int], bytes], *, gzipped: bool) -> None:
        self._read = read
        self._inflate = zlib.decompressobj(16 + zlib.MAX_WBITS) if gzipped else None
        self._buffer = b''
        self._ended = False

    def read(self, size: int) -> bytes:
        while len(self._buffer) < size and not self._ended:
            raw = self._read(CHUNK)
            if not raw:
                self._ended = True
                if self._inflate is not None:
                    self._buffer += self._inflate.flush()
                break
            self._buffer += self._inflate.decompress(raw) if self._inflate is not None else raw
        taken, self._buffer = self._buffer[:size], self._buffer[size:]
        return taken

    def rest(self) -> Iterator[bytes]:
        while True:
            chunk = self.read(CHUNK)
            if not chunk:
                return
            yield chunk
