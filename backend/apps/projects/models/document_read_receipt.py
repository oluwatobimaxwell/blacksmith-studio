"""`ProjectDocumentReadReceipt` — per-user read stamp on a project doc.

Replaces the single `ProjectDocument.last_read_at` column now that a
project can have several humans: each member's read state is their
own. `is_read` derivation stays the same — a receipt older than the
doc's `updated_at` reads as unread again after an agent re-stamp.
"""

from django.conf import settings
from django.db import models

from utils.models import BaseModel


class ProjectDocumentReadReceipt(BaseModel):
    document = models.ForeignKey(
        'projects.ProjectDocument',
        on_delete=models.CASCADE,
        related_name='read_receipts',
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='project_document_read_receipts',
    )
    last_read_at = models.DateTimeField()

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['document', 'user'],
                name='unique_read_receipt_per_document_user',
            ),
        ]
        indexes = [
            models.Index(fields=['document', 'user']),
        ]

    def __str__(self) -> str:
        return f'doc={self.document_id} read by user={self.user_id}'
