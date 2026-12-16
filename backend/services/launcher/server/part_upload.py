"""`PartUpload` — a stream of unknown length, PUT in parts to signed URLs.

The backend opens a multipart upload and signs a URL per part; this sends
the bytes and answers each part's ETag, for the backend to complete it.
Nothing is written to disk: one part at a time is held in memory.
"""
from __future__ import annotations

import urllib.request
from collections.abc import Iterable

from services.launcher.server.errors import LauncherError

__all__ = ['PartUpload']


class PartUpload:
    def __init__(self, urls: list[str], *, part_bytes: int, timeout: int) -> None:
        self._urls = urls
        self._part_bytes = part_bytes
        self._timeout = timeout

    def send(self, chunks: Iterable[bytes]) -> list[str]:
        etags: list[str] = []
        buffer = bytearray()
        for chunk in chunks:
            buffer += chunk
            if len(buffer) >= self._part_bytes:
                # Sent as it is, a chunk over at most: no copy of the part.
                etags.append(self._put(len(etags), buffer))
                buffer = bytearray()
        if buffer or not etags:
            etags.append(self._put(len(etags), buffer))
        return etags

    def _put(self, index: int, body: bytearray) -> str:
        if index >= len(self._urls):
            raise LauncherError('the archive outgrew the parts it was given')
        request = urllib.request.Request(self._urls[index], data=body, method='PUT')
        try:
            with urllib.request.urlopen(request, timeout=self._timeout) as answer:
                return answer.headers.get('ETag', '')
        except Exception as exc:
            raise LauncherError(f'part {index + 1} was refused: {str(exc)[:200]}') from exc
