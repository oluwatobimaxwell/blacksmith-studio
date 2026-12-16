"""A ticket's or a chat's machine against its branch on GitHub: `GET …/<id>/branch/sync/`, and `POST` to bring them in step."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers.branch_sync import BranchSyncSerializer
from apps.sprints.views.task_decision import TaskDecisionMixin


class TaskBranchSyncMixin(TaskDecisionMixin):
    """For `TaskViewSet` and `ProjectSessionViewSet`. Read in the machine by the worker that can reach it; this answers with what was last read
    and asks for it again when it is old. Each new reading is sent on the project's channel."""

    @extend_schema(responses={200: BranchSyncSerializer})
    @action(detail=True, methods=['get'], url_path='branch/sync', pagination_class=None, filter_backends=[])
    def branch_sync(self, request: Request, pk: str | None = None) -> Response:
        from apps.sandboxes.services import BranchSync, MachineReads

        task = self.get_object()
        sync = BranchSync()
        snapshot = sync.snapshot(task, sync.machine(task))
        if snapshot['sandbox_id']:
            MachineReads().ask(task, snapshot['checked_at'])
        return Response(BranchSyncSerializer(snapshot).data)

    @extend_schema(request=None, responses={202: BranchSyncSerializer})
    @branch_sync.mapping.post
    def sync_branch(self, request: Request, pk: str | None = None) -> Response:
        """Commit what the machine has not, push what GitHub lacks, and take what GitHub has on top. The ticket's
        owner, or whoever manages its project."""
        from apps.sandboxes.services import BranchSync
        from apps.sandboxes.tasks import sync_branch

        from apps.sprints.utils.subject_ids import live_of

        task = self._subject_to_decide(request)
        sync = BranchSync()
        machine = sync.machine(task)
        refusal = sync.refusal(task, machine)
        if refusal:
            raise ValidationError({'detail': refusal})
        sync_branch.delay(**live_of(task))
        return Response(BranchSyncSerializer(sync.snapshot(task, machine)).data, status=202)
