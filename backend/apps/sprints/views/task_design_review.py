"""A ticket's design review: whether it needs one, the verdicts and giving one, and the notes on what the reviewer
saw. Whether it needs one is set on the ticket's form (`TaskDocument`)."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import (
    DesignNoteInputSerializer,
    DesignNoteMoveInputSerializer,
    DesignNoteRedrawInputSerializer,
    DesignReviewInputSerializer,
    DesignReviewStateSerializer,
)
from apps.sprints.services.checks.design_note_service import DesignNoteService
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.tasks.task_ownership import TaskOwnership
from apps.sprints.utils.mutation_attempt import MutationAttempt

__all__ = ['TaskDesignReviewMixin']


class TaskDesignReviewMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`: a person looking at how the change looks, after QA, on the work
    that needs it."""

    @extend_schema(request=None, responses={200: DesignReviewStateSerializer})
    @action(detail=True, methods=['get'], url_path='design-review', pagination_class=None)
    def design_review(self, request: Request, pk: str | None = None) -> Response:
        """Whether the ticket needs a design review, and every verdict on it."""
        return Response(self._design_review_state(request, self.get_object()))

    @extend_schema(request=DesignReviewInputSerializer, responses={200: DesignReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path='design-review/verdict')
    def give_design_review(self, request: Request, pk: str | None = None) -> Response:
        """Approve how the change looks, or ask for changes with what to change."""
        task = self.get_object()
        TaskOwnership.require(request.user, task)
        data = DesignReviewInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: DesignReviewService().review(task, user=request.user, **data.validated_data))
        task.refresh_from_db()
        return Response(self._design_review_state(request, task))

    @extend_schema(request=DesignNoteInputSerializer, responses={200: DesignReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path='design-review/notes')
    def write_design_note(self, request: Request, pk: str | None = None) -> Response:
        """A note on what the reviewer saw, on a page and at a width, kept until it is resolved."""
        task = self._reviewable_task(request)
        data = DesignNoteInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: DesignNoteService().write(task, user=request.user, **data.validated_data))
        return Response(self._design_review_state(request, task))

    @extend_schema(request=DesignNoteMoveInputSerializer, responses={200: DesignReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path=r'design-review/notes/(?P<note_id>[0-9a-f-]+)/state')
    def move_design_note(self, request: Request, pk: str | None = None, note_id: str | None = None) -> Response:
        """Reopen a note, or resolve it."""
        task = self._reviewable_task(request)
        note = self._note(task, note_id)
        data = DesignNoteMoveInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: DesignNoteService().move_as_reviewer(note, user=request.user, **data.validated_data))
        return Response(self._design_review_state(request, task))

    @extend_schema(request=DesignNoteRedrawInputSerializer, responses={200: DesignReviewStateSerializer})
    @action(detail=True, methods=['post'], url_path=r'design-review/notes/(?P<note_id>[0-9a-f-]+)/drawing')
    def redraw_design_note(self, request: Request, pk: str | None = None, note_id: str | None = None) -> Response:
        """A note's screenshot drawn on again."""
        task = self._reviewable_task(request)
        note = self._note(task, note_id)
        data = DesignNoteRedrawInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        MutationAttempt.run(lambda: DesignNoteService().redraw(note, user=request.user, **data.validated_data))
        return Response(self._design_review_state(request, task))

    @staticmethod
    def _note(task, note_id):
        note = task.design_notes.filter(pk=note_id).first()
        if note is None:
            raise NotFound('No such note here.')
        return note

    def _reviewable_task(self, request: Request):
        task = self.get_object()
        if not DesignReviewService.can_review(request.user, task):
            raise PermissionDenied('Only its owner, or whoever manages the project, reviews its design.')
        return task

    @staticmethod
    def _design_review_state(request: Request, task) -> dict:
        service = DesignReviewService()
        return DesignReviewStateSerializer({
            'required': service.applies(task),
            'needed': service.needed(task),
            'result': task.design_review_result,
            'reviews': list(service.reviews(task)),
            'notes': list(DesignNoteService().notes(task)),
            'can_review': service.can_review(request.user, task),
        }, context={'request': request}).data
