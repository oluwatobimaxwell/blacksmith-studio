"""The review comments left on a ticket's change, or a project session's, by anyone who can see it."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import CodeNoteInputSerializer, CodeReviewStateSerializer, DesignNoteMoveInputSerializer
from apps.sprints.services.checks.code_note_service import CodeNoteService
from apps.sprints.services.tasks.task_ownership import TaskOwnership
from apps.sprints.utils.mutation_attempt import MutationAttempt

__all__ = ['TaskCodeReviewMixin']


class TaskCodeReviewMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`. Seeing the work is enough to comment on it; every call answers with
    the comments as they stand after."""

    @extend_schema(request=None, responses={200: CodeReviewStateSerializer})
    @action(detail=True, methods=['get'], url_path='code-review', pagination_class=None)
    def code_review(self, request: Request, pk: str | None = None) -> Response:
        """Every review comment on the change, by file and line."""
        return Response(self._code_review_state(request, self.get_object()))

    @extend_schema(request=CodeNoteInputSerializer, responses={200: CodeReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path='code-review/notes')
    def write_code_note(self, request: Request, pk: str | None = None) -> Response:
        """A comment on picked lines of the change, kept until it is resolved."""
        subject = self.get_object()
        data = CodeNoteInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: CodeNoteService().write(subject, user=request.user, **data.validated_data))
        return Response(self._code_review_state(request, subject))

    @extend_schema(request=DesignNoteMoveInputSerializer, responses={200: CodeReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path=r'code-review/notes/(?P<note_id>[0-9a-f-]+)/state')
    def move_code_note(self, request: Request, pk: str | None = None, note_id: str | None = None) -> Response:
        """Reopen a comment, or resolve it: its author, the work's owner, or whoever manages the project."""
        subject = self.get_object()
        note = subject.code_notes.filter(pk=note_id).first()
        if note is None:
            raise NotFound('No such comment here.')
        if not CodeNoteService.may_move(request.user, note):
            raise PermissionDenied("Only the comment's author, the work's owner, or whoever manages the project moves it.")
        data = DesignNoteMoveInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: CodeNoteService().move_as_reviewer(note, user=request.user, **data.validated_data))
        return Response(self._code_review_state(request, subject))

    @staticmethod
    def _code_review_state(request: Request, subject) -> dict:
        decides = TaskOwnership.may_decide(request.user, subject)
        context = {'request': request, 'decides': decides}
        return CodeReviewStateSerializer({'notes': CodeNoteService().notes(subject)}, context=context).data
