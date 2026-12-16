"""`ToolCards` — what the thread shows for a tool call, once it has run."""

from __future__ import annotations

import json
import logging
from functools import cache
from typing import Any, Callable

from apps.ai.models import Message
from apps.ai.services.message_push import broadcast_message_updated
from apps.ai.framework.runner.document_write_card import DocumentWriteCard
from apps.ai.framework.runner.task_change_card import TaskChangeCard
from apps.ai.framework.runner.tasks_card import TasksCard

__all__ = ['ToolCards']

logger = logging.getLogger(__name__)

#: What a tool's result becomes on the thread.
Card = Callable[[dict[str, Any]], dict[str, Any]]


class ToolCards:
    """A card is written for the tools named here, and for no other: the
    rest are the agent's own steps, and the thread hides them.

    The card is kept on the message and sent again on the conversation's
    topic, so an open thread turns the call into its result without
    asking the API."""

    _registered: dict[str, Card] = {}

    @classmethod
    def register(cls, cards: dict[str, Card]) -> None:
        """Cards for the tools of a product's own agents, by the tool's name."""
        cls._registered.update(cards)

    @classmethod
    @cache
    def _own(cls) -> dict[str, Card]:
        # The tools import the framework, so they are read on first use, not at import.
        from studio.agent.tools.planning.sprints.draft_sprint_tasks import DraftSprintTasksTool
        from studio.agent.tools.planning.sprints.update_sprint import UpdateSprintTool
        from studio.agent.tools.planning.tasks.add_task import AddTaskTool
        from studio.agent.tools.planning.tasks.remove_task import RemoveTaskTool
        from studio.agent.tools.planning.tasks.update_task import UpdateTaskTool
        from studio.agent.tools.writing.docs.update_document import UpdateDocumentTool

        return {
            DraftSprintTasksTool.name: TasksCard(),
            AddTaskTool.name: TaskChangeCard(),
            UpdateTaskTool.name: TaskChangeCard(),
            **{tool.name: DocumentWriteCard() for tool in (UpdateSprintTool, RemoveTaskTool, UpdateDocumentTool)},
        }

    @classmethod
    def summaries(cls) -> dict[str, Card]:
        return {**cls._own(), **cls._registered}

    def stamp(self, message: Message, results: list[dict[str, Any]]) -> None:
        names = {
            block.get('id'): block.get('name')
            for block in message.content_blocks or []
            if isinstance(block, dict) and block.get('type') == 'tool_use'
        }
        cards = {}
        for result in results:
            call = result.get('tool_use_id')
            summarise = self.summaries().get(names.get(call))
            if summarise is not None:
                cards[call] = {'tool': names[call], **self._card(result, summarise)}
        if not cards:
            return
        message.tool_cards = {**(message.tool_cards or {}), **cards}
        message.save(update_fields=['tool_cards', 'updated_at'])
        broadcast_message_updated(message)

    @staticmethod
    def _card(result: dict[str, Any], summarise: Card) -> dict[str, Any]:
        """A tool's own refusal is a sentence written for the reader and is
        shown; an exception is not, and the card only says it failed."""
        if result.get('is_error'):
            return {'ok': False}
        content = result.get('content')
        if isinstance(content, list):
            # A result with a picture: its words are its first block.
            content = next((block.get('text') for block in content if block.get('type') == 'text'), '')
        try:
            data = json.loads(content or '')
        except (TypeError, ValueError):
            logger.warning('tool cards: a result that is not JSON for %s', result.get('tool_use_id'))
            return {'ok': False}
        if not isinstance(data, dict) or data.get('ok') is False:
            message = data.get('message', '') if isinstance(data, dict) else ''
            return {'ok': False, 'message': message}
        return {'ok': True, **summarise(data)}
