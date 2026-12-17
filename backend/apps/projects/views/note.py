"""CRUD surface for project notes.

The apprentice captures notes from their day-to-day work; the
planner agent grounds future sprints in unused notes; addressed
notes show up in the growth review. This view handles the manual
side — capture, edit body/intent, delete, plus resolve/reopen
(POST /notes/<id>/resolve/ and /reopen/). The planner-driven
transitions (`in_brief`, `in_task`) and the PR-merge finaliser stay
server-side and are not reachable via raw PATCH.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.projects.access import ProjectAccess
from apps.projects.models import NoteState, Project, ProjectNote
from apps.projects.serializers import (
    ProjectNoteCountsSerializer,
    ProjectNoteSerializer,
)
from apps.projects.services import NoteResolutionError, NoteResolutionService


__all__ = ['ProjectNoteViewSet']


_TRUTHY = {'1', 'true', 'yes', 'on'}
_FALSY = {'0', 'false', 'no', 'off'}


def _parse_resolved(raw: str | None) -> bool | None:
    if raw is None or raw == '':
        return None
    value = raw.strip().lower()
    if value in _TRUTHY:
        return True
    if value in _FALSY:
        return False
    raise ValidationError({'resolved': 'Expected true or false.'})


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Required. Scope notes to this project.',
                required=True,
            ),
            OpenApiParameter(
                'state', str, OpenApiParameter.QUERY,
                description=(
                    'Optional exact-state filter (captured | in_brief | '
                    'in_task | addressed).'
                ),
                required=False,
            ),
            OpenApiParameter(
                'resolved', bool, OpenApiParameter.QUERY,
                description=(
                    '`true` returns only notes whose linked task has '
                    'shipped (state=addressed). `false` returns the '
                    'working set (every other state). Omit for both.'
                ),
                required=False,
            ),
        ],
    ),
)
class ProjectNoteViewSet(ModelViewSet):
    serializer_class = ProjectNoteSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return ProjectNote.objects.none()
        qs = ProjectNote.objects.filter(
            ProjectAccess.member_q(self.request.user),
        ).select_related('project', 'task', 'created_by_user')
        # Reads are shared across the team; edits and deletes stay
        # with the note's author (or the owner, who also inherits
        # legacy/agent-sourced rows where the author is null).
        if self.action in ('update', 'partial_update', 'destroy'):
            from django.db.models import Q as _Q

            qs = qs.filter(
                _Q(created_by_user=self.request.user)
                | _Q(project__user=self.request.user),
            )
        if self.action == 'list':
            project_id = self.request.query_params.get('project_id')
            if not project_id:
                raise ValidationError({'project_id': 'Required.'})
            qs = qs.filter(project_id=project_id)
            state = self.request.query_params.get('state')
            if state:
                qs = qs.filter(state=state)
            resolved = _parse_resolved(
                self.request.query_params.get('resolved'),
            )
            if resolved is True:
                qs = qs.filter(state=NoteState.ADDRESSED)
            elif resolved is False:
                qs = qs.exclude(state=NoteState.ADDRESSED)
        return qs.order_by('-created_at')

    def perform_create(self, serializer):
        project_id = self.request.data.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        project = (
            ProjectAccess.projects_for(self.request.user)
            .filter(id=project_id)
            .first()
        )
        if project is None:
            raise NotFound('Project not found.')
        serializer.save(
            project=project, created_by_user=self.request.user,
        )

    def _get_note_for_resolution(self, request: Request, pk) -> ProjectNote:
        """Resolve the note the caller can act on. Access mirrors the
        LIST queryset (any active project member); the tighter
        author-or-owner gate is reserved for destructive edits."""
        base = ProjectNote.objects.filter(
            ProjectAccess.member_q(request.user),
        ).select_related('project', 'task')
        try:
            return base.get(pk=pk)
        except ProjectNote.DoesNotExist as exc:
            raise NotFound('Note not found.') from exc

    @extend_schema(request=None, responses={200: ProjectNoteSerializer})
    @action(detail=True, methods=['post'], url_path='resolve')
    def resolve(self, request: Request, pk=None) -> Response:
        """Mark the note as resolved. Any project member can flip it —
        accountability lives in the audit trail (note metadata), same
        pattern as task status transitions. Idempotent."""
        note = self._get_note_for_resolution(request, pk)
        updated = NoteResolutionService().mark_resolved(note=note)
        return Response(ProjectNoteSerializer(updated).data)

    @extend_schema(request=None, responses={200: ProjectNoteSerializer})
    @action(detail=True, methods=['post'], url_path='reopen')
    def reopen(self, request: Request, pk=None) -> Response:
        """Reopen a manually-resolved note. Refuses reopens on
        PR-driven closures — that state is set by the merge webhook
        as system truth, and overwriting it here would silently
        rewrite audit."""
        note = self._get_note_for_resolution(request, pk)
        try:
            updated = NoteResolutionService().reopen(note=note)
        except NoteResolutionError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ProjectNoteSerializer(updated).data)

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Required. Scope counts to this project.',
                required=True,
            ),
        ],
        responses=ProjectNoteCountsSerializer,
    )
    @action(detail=False, methods=['get'], url_path='counts')
    def counts(self, request: Request) -> Response:
        """Aggregate note counts split by resolution. Powers the
        segment badges on the notes page without a second list
        fetch per filter switch."""
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        scoped = ProjectNote.objects.filter(
            ProjectAccess.member_q(request.user), project_id=project_id,
        )
        resolved_count = scoped.filter(state=NoteState.ADDRESSED).count()
        unresolved_count = scoped.exclude(state=NoteState.ADDRESSED).count()
        payload = ProjectNoteCountsSerializer({
            'unresolved': unresolved_count,
            'resolved': resolved_count,
        }).data
        return Response(payload, status=status.HTTP_200_OK)
