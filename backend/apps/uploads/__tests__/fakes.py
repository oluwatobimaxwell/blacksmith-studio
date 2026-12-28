"""A bucket held in memory, for tests that must never reach real storage."""

from __future__ import annotations

from apps.uploads.services.bucket import StoredObject, media_type


class FakeBucket:
    def __init__(self, *, configured: bool = True) -> None:
        self._configured = configured
        self.objects: dict[str, StoredObject] = {}
        self.texts: dict[str, str] = {}
        #: Objects whose bytes are not text, as an archive's.
        self.bodies: dict[str, bytes] = {}
        self.deleted: list[str] = []
        self.refuse_delete = False

    def configured(self) -> bool:
        return self._configured

    def put_url(self, key: str, *, content_type: str, size: int) -> str:
        return f'https://bucket.test/{key}?signed'

    def get_url(self, key: str, *, download_as: str = '') -> str:
        return f'https://bucket.test/{key}?read' + (f'&as={download_as}' if download_as else '')

    def arrive(self, key: str, *, size: int, content_type: str, text: str = '') -> None:
        """What the browser's PUT would have left."""
        self.objects[key] = StoredObject(size=size, content_type=media_type(content_type))
        self.texts[key] = text

    def put_text(self, key: str, text: str, *, content_type: str) -> int:
        size = len(text.encode('utf-8'))
        self.arrive(key, size=size, content_type=content_type, text=text)
        return size

    def put_bytes(self, key: str, body: bytes, *, content_type: str) -> int:
        self.objects[key] = StoredObject(size=len(body), content_type=media_type(content_type))
        self.bodies[key] = body
        return len(body)

    def read_text(self, key: str) -> str:
        return self.texts[key]

    def read_bytes(self, key: str) -> bytes:
        return self.bodies[key] if key in self.bodies else self.texts[key].encode('utf-8')

    def head(self, key: str) -> StoredObject | None:
        return self.objects.get(key)

    def delete(self, key: str) -> None:
        if self.refuse_delete:
            raise OSError('storage said no')
        self.objects.pop(key, None)
        self.texts.pop(key, None)
        self.deleted.append(key)
