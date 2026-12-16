"""`ArtifactSuggestions` — changes suggested in a comment thread, then accepted or rejected. The change itself is
applied where the artifact is edited; accepting one here records it and resolves its thread."""

from __future__ import annotations

from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.projects.artifacts.artifact_types import ArtifactTypes
from apps.projects.artifacts.comments.artifact_threads import ArtifactThreads
from apps.projects.artifacts.comments.thread_events import ThreadEvents
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.models import (
    ArtifactSuggestion,
    ArtifactSuggestionStatus,
    ArtifactThread,
    ArtifactThreadStatus,
)

__all__ = ['ArtifactSuggestions']


class ArtifactSuggestions:
    def suggest(self, thread: ArtifactThread, change: dict[str, Any], *, agent_slug: str) -> ArtifactSuggestion:
        if thread.status == ArtifactThreadStatus.RESOLVED:
            raise ArtifactRefused('That comment is resolved.')
        rules = ArtifactTypes.of(thread.document.format).comment_rules()
        suggestion = ArtifactSuggestion.objects.create(
            thread=thread, change=rules.change(thread, change), made_by_agent_slug=agent_slug
        )
        ThreadEvents.changed(thread.document)
        return suggestion

    @transaction.atomic
    def decide(self, suggestion: ArtifactSuggestion, *, accepted: bool) -> ArtifactSuggestion:
        if suggestion.status != ArtifactSuggestionStatus.PENDING:
            raise ArtifactRefused('That suggestion is already decided.')
        suggestion.status = ArtifactSuggestionStatus.ACCEPTED if accepted else ArtifactSuggestionStatus.REJECTED
        suggestion.decided_at = timezone.now()
        suggestion.save(update_fields=['status', 'decided_at', 'updated_at'])
        if accepted:
            ArtifactThreads(suggestion.thread.document).resolve(suggestion.thread, resolved=True)
        else:
            ThreadEvents.changed(suggestion.thread.document)
        return suggestion
