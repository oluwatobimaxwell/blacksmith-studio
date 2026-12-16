"""A ticket's or a chat's QA checklist: `GET …/<id>/qa/`, and adding and marking its cases."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.sprints.serializers import (
    AddQaCaseInputSerializer,
    MarkQaCaseInputSerializer,
    QaCaseRecordSerializer,
    QaCaseSerializer,
    QaChecklistSerializer,
)
from apps.sprints.services import TaskMutationError
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService
from apps.sprints.utils.subject_ids import subject_of


class TaskQaMixin:
    """For `TaskViewSet` and `ProjectSessionViewSet`: the test cases run before the work is accepted."""

    @extend_schema(responses={200: QaChecklistSerializer})
    @action(detail=True, methods=['get'], url_path='qa', pagination_class=None)
    def qa(self, request: Request, pk: str | None = None) -> Response:
        """Every test case on the ticket, and how many are left to pass."""
        task = self.get_object()
        return Response(self._checklist(task))

    @extend_schema(request=AddQaCaseInputSerializer, responses={201: QaCaseSerializer})
    @action(detail=True, methods=['post'], url_path='qa/cases')
    def add_qa_case(self, request: Request, pk: str | None = None) -> Response:
        """A case a person adds to the checklist themselves."""
        task = self.get_object()
        data = AddQaCaseInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            case = QaChecklistService().add(task, user=request.user, **data.validated_data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(self._case_data(task, case.pk), status=201)

    @extend_schema(responses={200: QaCaseRecordSerializer})
    @action(detail=True, methods=['get'], url_path=r'qa/cases/(?P<case_id>[^/.]+)')
    def qa_case(self, request: Request, pk: str | None = None, case_id: str | None = None) -> Response:
        """One case with its history, and the cases before and after it, for its panel."""
        case = self._case(case_id)
        service = QaChecklistService()
        context = {
            'request': request, 'around': service.around(case, self.get_object()), 'can_mark': service.can_change(subject_of(case)),
        }
        return Response(QaCaseRecordSerializer(case, context=context).data)

    @extend_schema(request=MarkQaCaseInputSerializer, responses={200: QaCaseSerializer})
    @action(detail=True, methods=['post'], url_path=r'qa/cases/(?P<case_id>[^/.]+)/mark')
    def mark_qa_case(self, request: Request, pk: str | None = None, case_id: str | None = None) -> Response:
        """Whether a case passed. A failure needs a note; either may carry proof."""
        case = self._case(case_id)
        data = MarkQaCaseInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            QaChecklistService().mark(case, user=request.user, **data.validated_data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(self._case_data(subject_of(case), case.pk))

    @extend_schema(request=None, responses={200: QaCaseSerializer})
    @action(
        detail=True, methods=['delete'],
        url_path=r'qa/cases/(?P<case_id>[^/.]+)/evidence/(?P<evidence_id>[^/.]+)',
    )
    def drop_qa_evidence(
        self, request: Request, pk: str | None = None, case_id: str | None = None, evidence_id: str | None = None,
    ) -> Response:
        """One file taken back off a marked case."""
        case = self._case(case_id)
        try:
            QaChecklistService().drop_evidence(case, evidence_id)
        except TaskMutationError as exc:
            raise NotFound(str(exc)) from exc
        return Response(self._case_data(subject_of(case), case.pk))

    def _case(self, case_id: str | None):
        """The case with its history read in. A case a chat wrote for this ticket stays the chat's."""
        case = QaChecklistService().cases(self.get_object()).filter(pk=case_id).first()
        if case is None:
            raise NotFound('No such test case here.')
        return case

    def _case_data(self, task, case_id) -> dict:
        """The case as it stands after a change, read once with its history."""
        case = QaChecklistService().cases(task).get(pk=case_id)
        return QaCaseSerializer(case, context={'request': self.request}).data

    def _checklist(self, task) -> dict:
        service = QaChecklistService()
        progress = service.progress(task)
        return QaChecklistSerializer({
            'cases': list(service.cases(task)),
            'total': progress.total,
            'passed': progress.passed,
            'failed': progress.failed,
            'left': progress.left,
            'can_mark': service.can_change(task),
            'gates': service.gates(task),
        }, context={'request': self.request}).data
