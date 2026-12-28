"""`UploadLimits` — what each purpose takes: which types, how large, how many."""

from __future__ import annotations

from dataclasses import dataclass

from apps.uploads.enums import UploadPurpose

__all__ = ['UploadLimit', 'UploadLimits']

MB = 1024 * 1024


@dataclass(frozen=True)
class UploadLimit:
    #: Type prefixes or exact types; empty takes any.
    types: tuple[str, ...]
    max_bytes: int
    per_request: int
    #: How the types are said to a person.
    types_said: str = ''
    #: A smaller cap for pictures, when they go to the model.
    max_picture_bytes: int | None = None

    def refusal(self, name: str, content_type: str, size: int) -> str:
        """Why this file may not be uploaded, or ''."""
        if self.types and not content_type.startswith(self.types):
            return f'{name} is not {self.types_said}.'
        if self.max_picture_bytes is not None and content_type.startswith('image/') and size > self.max_picture_bytes:
            return f'{name} is larger than {self.max_picture_bytes // MB} MB. Send a smaller picture, or a cropped one.'
        if size > self.max_bytes:
            return f'{name} is larger than {self.max_bytes // MB} MB.'
        return ''


class UploadLimits:
    TABLE: dict[str, UploadLimit] = {
        UploadPurpose.QA_EVIDENCE: UploadLimit(
            types=('image/', 'video/', 'application/pdf', 'text/plain'),
            max_bytes=25 * MB,
            per_request=5,
            types_said='an image, a video, a PDF or a text file',
        ),
        UploadPurpose.PREVIEW_SHOT: UploadLimit(
            types=('image/png',), max_bytes=10 * MB, per_request=5, types_said='a PNG screenshot'
        ),
        UploadPurpose.DESIGN_REVIEW: UploadLimit(
            types=('image/', 'video/'),
            max_bytes=25 * MB,
            per_request=5,
            types_said='an image or a video',
        ),
        UploadPurpose.CHAT_ATTACHMENT: UploadLimit(
            types=(), max_bytes=20 * MB, per_request=10, max_picture_bytes=10 * MB
        ),
        UploadPurpose.TASK_MESSAGE: UploadLimit(
            types=(), max_bytes=20 * MB, per_request=10, max_picture_bytes=10 * MB
        ),
        UploadPurpose.IMPORT: UploadLimit(
            types=('text/csv',), max_bytes=5 * MB, per_request=1, types_said='a CSV file'
        ),
        UploadPurpose.PROFILE_PHOTO: UploadLimit(
            types=('image/jpeg', 'image/png', 'image/webp'),
            max_bytes=5 * MB,
            per_request=1,
            types_said='a JPEG, PNG or WebP image',
        ),
        UploadPurpose.CV: UploadLimit(types=('application/pdf',), max_bytes=5 * MB, per_request=1, types_said='a PDF'),
        UploadPurpose.PROFILE_CV: UploadLimit(
            types=('application/pdf',), max_bytes=5 * MB, per_request=1, types_said='a PDF'
        ),
        UploadPurpose.PROJECT_DOC: UploadLimit(types=(), max_bytes=20 * MB, per_request=10),
        # Kept as plain text, so opening its link shows the HTML rather than running it outside the page's frame.
        UploadPurpose.ARTIFACT: UploadLimit(
            types=('text/plain',), max_bytes=1 * MB, per_request=1, types_said="a page's HTML, sent as plain text"
        ),
        UploadPurpose.WHITEBOARD_IMAGE: UploadLimit(
            types=('image/jpeg', 'image/png', 'image/webp', 'image/gif'),
            max_bytes=10 * MB,
            per_request=1,
            types_said='a JPEG, PNG, WebP or GIF image',
        ),
        UploadPurpose.APP_BUNDLE: UploadLimit(
            types=('application/zip', 'application/x-zip-compressed'),
            max_bytes=50 * MB,
            per_request=1,
            types_said='a .zip bundle',
        ),
        UploadPurpose.APP_SOURCE: UploadLimit(
            types=('application/zip',), max_bytes=50 * MB, per_request=1, types_said="an app's source as a .zip"
        ),
        UploadPurpose.BOARD_LOGO: UploadLimit(
            types=('image/jpeg', 'image/png', 'image/webp'),
            max_bytes=2 * MB,
            per_request=1,
            types_said='a JPEG, PNG or WebP image',
        ),
    }

    @classmethod
    def for_purpose(cls, purpose: str) -> UploadLimit:
        return cls.TABLE[purpose]
