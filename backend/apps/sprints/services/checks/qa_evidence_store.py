"""`QaEvidenceStore` — the files attached to a failed test case, kept, and taken back."""

from __future__ import annotations

import logging
from typing import Iterable

from django.db.models import QuerySet

from apps.uploads.models import Upload

from apps.sprints.models import QaCaseMark, QaEvidence

__all__ = ['QaEvidenceStore']

logger = logging.getLogger(__name__)


class QaEvidenceStore:
    def keep(self, mark: QaCaseMark, uploads: Iterable[Upload]) -> list[QaEvidence]:
        """Each checked upload, as evidence of this mark on the case. The file
        is already in the bucket at the upload's key."""
        return [
            QaEvidence.objects.create(
                case_id=mark.case_id, mark=mark, file=upload.key, original_name=upload.name,
                content_type=upload.content_type, size=upload.size,
            )
            for upload in uploads
        ]

    def discard(self, evidence: QuerySet[QaEvidence]) -> None:
        """The rows and their files. A file storage will not remove is logged
        and left: the row going is what the owner sees."""
        keys = []
        for item in evidence:
            keys.append(item.file.name)
            try:
                item.file.delete(save=False)
            except Exception:
                logger.warning('qa: could not remove the file for evidence %s', item.pk, exc_info=True)
        evidence.delete()
        Upload.objects.filter(key__in=keys).delete()
