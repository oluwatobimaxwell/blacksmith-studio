"""`AgentThreads` — what the agent does in a project's comment threads: answers one, and suggests a change in it. Each
returns the sentence for the agent and its status."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from django.db import transaction

from utils.uuid_text import UuidText

from apps.projects.artifacts.comments.artifact_suggestions import ArtifactSuggestions
from apps.projects.artifacts.comments.artifact_threads import ArtifactThreads
from apps.projects.artifacts.exceptions import ArtifactRefused
from apps.projects.models import ArtifactThread

__all__ = ['AgentThreads']


class AgentThreads:
    def __init__(self, project: Any, agent_slug: str) -> None:
        self._project = project
        self._agent_slug = agent_slug

    def reply(self, thread_id: str, body: str) -> tuple[str, int]:
        def act(thread: ArtifactThread) -> None:
            ArtifactThreads(thread.document).reply(thread, body, agent_slug=self._agent_slug)

        return self._answer(thread_id, act, 'Replied in the comment.')

    def suggest(self, thread_id: str, change: dict[str, Any], reply: str) -> tuple[str, int]:
        @transaction.atomic
        def act(thread: ArtifactThread) -> None:
            ArtifactSuggestions().suggest(thread, change, agent_slug=self._agent_slug)
            if reply.strip():
                ArtifactThreads(thread.document).reply(thread, reply, agent_slug=self._agent_slug, announce=False)

        return self._answer(
            thread_id, act, 'Suggested the change in the comment; the person accepts or rejects it there.'
        )

    def _answer(self, thread_id: str, act: Callable[[ArtifactThread], None], said: str) -> tuple[str, int]:
        thread = self._find(thread_id)
        if thread is None:
            return self._missing()
        try:
            act(thread)
        except ArtifactRefused as exc:
            return str(exc), 400
        return said, 200

    def _find(self, thread_id: str) -> ArtifactThread | None:
        if not UuidText.is_valid(thread_id):
            return None
        return (
            ArtifactThread.objects.select_related('document')
            .filter(pk=thread_id, document__project=self._project)
            .first()
        )

    @staticmethod
    def _missing() -> tuple[str, int]:
        return 'No comment in this project has that id: use the one the comment came with.', 404
