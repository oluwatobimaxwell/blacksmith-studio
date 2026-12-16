"""`ArchiveCipher` — a stream sealed in frames, with one box's own key.

AES-256-GCM, a frame at a time, so neither end ever holds a whole archive.
Each frame is its length, then its ciphertext; its nonce is its number, which
is safe because a key seals one archive only. The last frame says it is last
in its associated data, so an archive cut short, reordered or extended fails
to open rather than opening to less.
"""
from __future__ import annotations

from collections.abc import Iterable, Iterator

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

from services.launcher.server.buffers import Buffer
from services.launcher.server.errors import LauncherError

__all__ = ['ArchiveCipher']

FRAME_BYTES = 1 << 20
_TAG_BYTES = 16
_MORE, _LAST = b'more', b'last'


class ArchiveCipher:
    def __init__(self, key: bytes) -> None:
        if len(key) != 32:
            raise LauncherError('an archive key is 32 bytes')
        self._aead = AESGCM(key)

    def seal(self, chunks: Iterable[bytes]) -> Iterator[bytes]:
        frames = self._frames(chunks)
        pending = next(frames, b'')
        number = 0
        for frame in frames:
            yield self._sealed(number, pending, last=False)
            number, pending = number + 1, frame
        yield self._sealed(number, pending, last=True)

    def open(self, chunks: Iterable[bytes]) -> Iterator[bytes]:
        buffer = bytearray()
        number, ended = 0, False
        for chunk in chunks:
            buffer += chunk
            while len(buffer) >= 4:
                size = int.from_bytes(buffer[:4], 'big')
                if size > FRAME_BYTES + _TAG_BYTES or ended:
                    raise LauncherError('the archive is not one this key sealed')
                if len(buffer) < 4 + size:
                    break
                body = Buffer.take(buffer, size, start=4)
                plain, ended = self._opened(number, body)
                number += 1
                yield plain
        if buffer or not ended:
            raise LauncherError('the archive ended early')

    @staticmethod
    def _frames(chunks: Iterable[bytes]) -> Iterator[bytes]:
        buffer = bytearray()
        for chunk in chunks:
            buffer += chunk
            while len(buffer) >= FRAME_BYTES:
                yield Buffer.take(buffer, FRAME_BYTES)
        if buffer:
            yield bytes(buffer)

    def _sealed(self, number: int, plain: bytes, *, last: bool) -> bytes:
        body = self._aead.encrypt(self._nonce(number), plain, _LAST if last else _MORE)
        return len(body).to_bytes(4, 'big') + body

    def _opened(self, number: int, body: bytes) -> tuple[bytes, bool]:
        for marker, last in ((_MORE, False), (_LAST, True)):
            try:
                return self._aead.decrypt(self._nonce(number), body, marker), last
            except InvalidTag:
                continue
        raise LauncherError('the archive is not one this key sealed')

    @staticmethod
    def _nonce(number: int) -> bytes:
        return number.to_bytes(12, 'big')
