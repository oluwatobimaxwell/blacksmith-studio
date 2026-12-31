"""A file edited in the studio, saved into the ticket's or the chat's running machine, the repository's or one of a
Studio app the chat works on: `POST …/<id>/branch/file/save/`."""

from __future__ import annotations

import uuid

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.branch_file_save import BranchFileSaveSerializer
from apps.sprints.serializers.branch_file_save_queued import BranchFileSaveQueuedSerializer
from apps.sprints.views.task_decision import TaskDecisionMixin

#: A save not started by then is dropped: the studio stops waiting at 30s, and the task's own time limit (20s) fits
#: inside what is left.
SAVE_EXPIRES_SECONDS = 10


class TaskBranchFileSaveMixin(TaskDecisionMixin):
    """For `TaskViewSet` and `ProjectSessionViewSet`. The ticket's owner, or whoever manages its project. Written on the
    worker that reaches the machine; the outcome comes on the project's channel."""

    @extend_schema(request=BranchFileSaveSerializer, responses={202: BranchFileSaveQueuedSerializer})
    @action(detail=True, methods=['post'], url_path='branch/file/save', pagination_class=None, filter_backends=[])
    def save_branch_file(self, request: Request, pk: str | None = None) -> Response:
        from apps.sandboxes.services import FileSaves
        from apps.sandboxes.tasks import save_file

        from apps.sprints.utils.subject_ids import live_of

        task = self._subject_to_decide(request)
        body = BranchFileSaveSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        path, content = body.validated_data['path'].strip('/'), body.validated_data['content']
        encoding = body.validated_data['encoding']
        app_id = body.validated_data.get('app')
        refusal = FileSaves.refusal(task, path, content, user=request.user, app_id=app_id, encoding=encoding)
        if refusal:
            raise ValidationError({'detail': refusal})
        save_id = str(uuid.uuid4())
        save_file.apply_async(
            kwargs={
                'save_id': save_id,
                'path': path,
                'content': content,
                'encoding': encoding,
                'opened_sha': body.validated_data['opened_sha'],
                'user_id': str(request.user.pk),
                'app_id': str(app_id) if app_id else '',
                **live_of(task),
            },
            # Never written after the page has given up on it and told the person it was not saved.
            expires=SAVE_EXPIRES_SECONDS,
        )
        return Response(BranchFileSaveQueuedSerializer({'save_id': save_id}).data, status=202)
