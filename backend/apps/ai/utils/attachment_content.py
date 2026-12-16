"""`AttachmentContent` — classify a `MessageAttachment` and read its
body safely.

The history serializer (which inflates attachments into Anthropic
content blocks) and the upload validators both need the same answers:
is this an image the API will accept, a PDF, or text-shaped — and what
does it hold? Keeping those answers here stops the two from drifting.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from apps.ai.models import MessageAttachment


class AttachmentContent:
    #: The only image media types the Anthropic API accepts. Anything
    #: else (`.avif`, `.bmp`, `.tiff`, …) has to travel as a filename
    #: reference — sending it as an `image` block is a 400.
    IMAGE_MEDIA_TYPES: dict[str, tuple[str, ...]] = {
        'image/jpeg': ('.jpg', '.jpeg'),
        'image/png': ('.png',),
        'image/gif': ('.gif',),
        'image/webp': ('.webp',),
    }

    TEXT_SUFFIXES: tuple[str, ...] = (
        '.md', '.markdown', '.mdx', '.txt', '.log', '.csv',
        '.tsv', '.env', '.ini', '.conf', '.json', '.yaml', '.yml',
        '.toml', '.xml', '.html', '.htm', '.css', '.scss', '.sass',
        '.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx',
        '.py', '.rb', '.go', '.rs', '.java', '.kt', '.swift',
        '.c', '.h', '.cc', '.cpp', '.hpp', '.cs', '.php',
        '.sh', '.bash', '.zsh', '.fish', '.sql', '.graphql', '.gql',
    )

    #: OOXML suffix → the label reported to the model. The suffix also
    #: picks the converter, so this is the one table both the reader and
    #: the prompt block read from.
    OOXML_SUFFIXES: dict[str, str] = {
        '.docx': 'docx',
        '.pptx': 'pptx',
        '.xlsx': 'xlsx',
    }

    OOXML_MEDIA_TYPES: dict[str, str] = {
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
        'application/vnd.openxmlformats-officedocument.presentationml.presentation': '.pptx',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
    }

    TEXT_MEDIA_TYPES: frozenset[str] = frozenset({
        'application/json',
        'application/xml',
        'application/x-yaml',
        'application/yaml',
    })

    @classmethod
    def image_media_type(cls, attachment: 'MessageAttachment') -> str:
        """The media type to send an `image` block with, or `''` when
        this isn't an image the API can take."""
        mime = cls._mime(attachment)
        if mime in cls.IMAGE_MEDIA_TYPES:
            return mime
        name = cls._name(attachment)
        for media_type, suffixes in cls.IMAGE_MEDIA_TYPES.items():
            if name.endswith(suffixes):
                return media_type
        return ''

    @classmethod
    def is_pdf(cls, attachment: 'MessageAttachment') -> bool:
        return (
            cls._mime(attachment) == 'application/pdf'
            or cls._name(attachment).endswith('.pdf')
        )

    @classmethod
    def is_media(cls, attachment: 'MessageAttachment') -> bool:
        """An image or PDF — the kinds that become a media block rather
        than inlined text. Shared with the budget pass so allocation and
        rendering can't disagree about what an attachment is."""
        return bool(cls.image_media_type(attachment)) or cls.is_pdf(attachment)

    @classmethod
    def is_text(cls, attachment: 'MessageAttachment') -> bool:
        mime = cls._mime(attachment)
        if mime.startswith('text/') or mime in cls.TEXT_MEDIA_TYPES:
            return True
        return cls._name(attachment).endswith(cls.TEXT_SUFFIXES)

    @classmethod
    def ooxml_suffix(cls, attachment: 'MessageAttachment') -> str:
        """The extension an Office file converts as, or `''` when it
        isn't one. The declared media type wins over the filename — a
        browser knows what it uploaded better than a user who renamed
        it."""
        mime = cls._mime(attachment)
        if mime in cls.OOXML_MEDIA_TYPES:
            return cls.OOXML_MEDIA_TYPES[mime]
        name = cls._name(attachment)
        return next(
            (s for s in cls.OOXML_SUFFIXES if name.endswith(s)), '',
        )

    @classmethod
    def document_kind(cls, attachment: 'MessageAttachment') -> str:
        """What to call this file when handing its contents to a model."""
        suffix = cls.ooxml_suffix(attachment)
        if suffix:
            return cls.OOXML_SUFFIXES[suffix]
        return 'pdf' if cls.is_pdf(attachment) else 'document'

    @staticmethod
    def clip_utf8(text: str, limit: int) -> tuple[str, int, bool]:
        """Trim `text` to `limit` bytes without splitting a character,
        returning the trimmed text, its byte length, and whether it was
        cut. Byte-oriented because every budget downstream is."""
        encoded = (text or '').encode('utf-8')
        if len(encoded) <= limit:
            return text or '', len(encoded), False
        end = max(0, limit)
        # Walk back off a continuation byte so the slice ends on a
        # codepoint boundary — decoding a split character would drop it
        # and leave the reported length disagreeing with the text.
        while end > 0 and encoded[end] & 0xC0 == 0x80:
            end -= 1
        return encoded[:end].decode('utf-8'), end, True

    @staticmethod
    def read_bytes(
        attachment: 'MessageAttachment', limit: int,
    ) -> bytes | None:
        """Up to `limit` bytes of the stored file, or `None` when the
        object is missing / unreadable. Storage is remote, so a failure
        here is routine (expired object, transient S3 error) and must
        never take the turn down with it."""
        if not attachment.file:
            return None
        try:
            with attachment.file.open('rb') as handle:
                return handle.read(limit)
        except Exception:
            return None

    @classmethod
    def read_text(
        cls, attachment: 'MessageAttachment', limit: int,
    ) -> str | None:
        raw = cls.read_bytes(attachment, limit)
        if raw is None:
            return None
        return raw.decode('utf-8', errors='replace')

    @staticmethod
    def _mime(attachment: Any) -> str:
        return (getattr(attachment, 'content_type', '') or '').lower().strip()

    @staticmethod
    def _name(attachment: Any) -> str:
        return (getattr(attachment, 'original_name', '') or '').lower().strip()
