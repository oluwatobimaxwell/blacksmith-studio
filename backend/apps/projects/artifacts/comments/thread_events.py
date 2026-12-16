"""`ThreadEvents` — tells every open screen of a document that its comment threads changed, to read them again."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.realtime_v2.bus import RealtimeBus

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['THREADS_ACTION', 'ThreadEvents']

THREADS_ACTION = 'threads'


class ThreadEvents:
    @staticmethod
    def changed(document: 'ProjectDocument') -> None:
        RealtimeBus.document.publish(document.project_id, THREADS_ACTION, document_id=str(document.pk))
