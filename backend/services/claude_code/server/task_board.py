"""`TaskBoard` — the agent's task list for a session, kept whole from its one-task-at-a-time calls."""

from __future__ import annotations

import re
from typing import Any

from services.claude_code.server.card_tools import TASK_CREATE, TASK_UPDATE
from services.claude_code.server.events import TOOL, TOOL_RESULT, AgentEvent

__all__ = ['TaskBoard']

#: How the CLI answers a task made: "Task #3 created successfully: Run the tests".
CREATED = re.compile(r'Task #(\d+) created')

#: Where a task can stand. `deleted` takes it off the list.
STATUSES = ('pending', 'in_progress', 'completed')
DELETED = 'deleted'


class TaskBoard:
    """The agent makes its list one task per call and changes a task by the number the CLI gave it, which only that
    call's result names. Studio draws the whole list, so this keeps it: a task call that changes it carries the list
    as it then stands, under `todo`, in place of the call; one that changes nothing (a read, or a task this board never
    saw, as after a resume) carries nothing. A task stands under its call until its number comes back. A new task once
    every one is done starts a new list, as the CLI's own does: `list` counts them, so the chat keeps each."""

    def __init__(self) -> None:
        self._tasks: dict[str, dict[str, str]] = {}
        #: The calls that made a task whose number has not come back yet.
        self._made: set[str] = set()
        self._list = 1

    def shape(self, event: AgentEvent) -> AgentEvent:
        if event.kind == TOOL and isinstance(event.detail.get('task'), dict):
            call = event.detail.pop('task')
            if self._apply(str(event.detail.get('id') or ''), call):
                event.detail['todo'] = self._listing()
        elif event.kind == TOOL_RESULT and event.detail.get('id') in self._made:
            self._numbered(event)
        return event

    def _listing(self) -> dict[str, Any]:
        return {'list': self._list, 'tasks': [{'id': key, **task} for key, task in self._tasks.items()]}

    def _apply(self, call_id: str, call: dict[str, Any]) -> bool:
        if call.get('tool') == TASK_CREATE:
            self._create(call_id, call)
            return True
        return call.get('tool') == TASK_UPDATE and self._update(call)

    def _create(self, call_id: str, call: dict[str, Any]) -> None:
        if self._tasks and all(task['status'] == 'completed' for task in self._tasks.values()):
            self._tasks.clear()
            self._list += 1
        self._made.add(call_id)
        self._tasks[self._key(call_id)] = {
            'subject': call.get('subject') or '', 'active_form': call.get('active_form') or '', 'status': 'pending',
        }

    def _update(self, call: dict[str, Any]) -> bool:
        number = call.get('task_id') or ''
        task = self._tasks.get(number)
        if task is None:
            return False
        if call.get('status') == DELETED:
            del self._tasks[number]
            return True
        was = dict(task)
        if call.get('status') in STATUSES:
            task['status'] = call['status']
        for field in ('subject', 'active_form'):
            if call.get(field):
                task[field] = call[field]
        return task != was

    def _numbered(self, event: AgentEvent) -> None:
        """A task made gets the number the CLI gave it, so the calls that change it find it; one the CLI refused is
        dropped."""
        call_id = str(event.detail.get('id'))
        self._made.discard(call_id)
        key = self._key(call_id)
        if key not in self._tasks:
            return
        found = None if event.detail.get('failed') else CREATED.search(str(event.detail.get('output') or ''))
        if found is None:
            del self._tasks[key]
            return
        self._tasks = {(found.group(1) if each == key else each): task for each, task in self._tasks.items()}

    @staticmethod
    def _key(call_id: str) -> str:
        return f'call:{call_id}'
