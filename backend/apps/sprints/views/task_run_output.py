"""What one step of a run produced, for its detail.

`GET /tasks/<id>/runs/<run_id>/output/<ref>/`: what a command wrote.
`GET /tasks/<id>/runs/<run_id>/file/<ref>/`: the file an edit left.
"""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.models import TaskRun
from apps.sprints.serializers import RunStepOutputSerializer, TaskPrFileSerializer
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.task_work import RunTrailArchive

STEP = r'runs/(?P<run_id>[0-9a-f-]{{36}})/{what}/(?P<ref>[A-Za-z0-9_-]+)'


class TaskRunOutputMixin:
    """For `TaskViewSet`: a step's detail, read when the step is opened.

    Their own reads rather than fields on the runs: a run's outputs and files
    can be far larger than its steps, and only the one step somebody opens is
    wanted. What arrives after the read comes on the `task_output` socket."""

    @extend_schema(responses={200: RunStepOutputSerializer})
    @action(detail=True, methods=['get'], pagination_class=None, filter_backends=[], url_path=STEP.format(what='output'))
    def run_output(self, request: Request, pk: str | None = None, run_id: str = '', ref: str = '') -> Response:
        """What the command at one step of a run wrote, so far or in full."""
        run = self._run(run_id)
        return Response(RunStepOutputSerializer({'output': RunTrailArchive().output(run, ref)}).data)

    @extend_schema(responses={200: TaskPrFileSerializer})
    @action(detail=True, methods=['get'], pagination_class=None, filter_backends=[], url_path=STEP.format(what='file'))
    def run_file(self, request: Request, pk: str | None = None, run_id: str = '', ref: str = '') -> Response:
        """The file the edit at one step of a run left, read back from its sandbox."""
        change = RunTrailArchive().file(self._run(run_id), ref)
        if change is None:
            raise NotFound('This step kept no copy of the file.')
        return Response(TaskPrFileSerializer(change).data)

    def _run(self, run_id: str) -> TaskRun:
        """One of the subject's runs, for its chat's owner alone: its steps are the chat's."""
        run = self.get_object().runs.select_related('kept_trail', 'chat', 'session').filter(pk=run_id).first()
        if run is None:
            raise NotFound('This ticket has no such run.')
        ChatPrivacy.require(self.request.user, ChatPrivacy.owner_of(run))
        return run
