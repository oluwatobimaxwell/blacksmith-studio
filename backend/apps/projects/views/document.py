"""HTTP surface for project documents.

Docs are read team-wide (any active project member) and managed by the
team: members create, edit, and delete them. Agents add docs and change
them by their id (`AgentDocuments`).
"""

from __future__ import annotations

from django.db import transaction
from django.db.models import F, Prefetch
from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from utils.uuid_text import UuidText

from apps.projects.access import ProjectAccess
from apps.projects.models import (
    DOCUMENT_KIND_ORDER,
    MULTI_INSTANCE_KINDS,
    DocumentKind,
    ProjectDocument,
    ProjectDocumentReadReceipt,
)
from apps.projects.serializers import (
    DocLibrarySerializer,
    ProjectDocumentKindSerializer,
    ProjectDocumentSerializer,
    ReplaceDocumentFileInputSerializer,
    UploadDocumentsInputSerializer,
)
from apps.projects.filters import ProjectDocumentFilter
from apps.projects.services import DocumentUploads
from apps.sprints.services.chats.artifact_chats import ArtifactChats


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id',
                str,
                OpenApiParameter.QUERY,
                description='Required. Filter documents to this project.',
                required=True,
            ),
        ],
    ),
)
class ProjectDocumentViewSet(ModelViewSet):
    serializer_class = ProjectDocumentSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = ProjectDocumentFilter

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return ProjectDocument.objects.none()
        # Reads and writes are both team-wide: any active member of the
        # project can create, edit, and delete its docs. `member_q`
        # already scopes writes to the caller's projects.
        qs = (
            ProjectDocument.objects.filter(
                ProjectAccess.member_q(self.request.user),
            )
            .select_related('project', 'created_by_user', 'sprint')
            .annotate(agent_working=ArtifactChats.agent_working(), agent_waiting=ArtifactChats.agent_waiting())
            .prefetch_related(
                'read_receipts__user',
                Prefetch(
                    'read_receipts',
                    queryset=(
                        ProjectDocumentReadReceipt.objects.filter(last_read_at__gte=F('document__updated_at'))
                        .select_related('user')
                        .order_by('-last_read_at')
                    ),
                    to_attr='fresh_read_receipts',
                ),
            )
        )
        # On list, require project_id so apprentices don't accidentally
        # fan out across their projects.
        if self.action == 'list':
            project_id = self.request.query_params.get('project_id')
            if not project_id:
                raise ValidationError({'project_id': 'Required.'})
            qs = qs.filter(project_id=project_id)
        return qs.order_by('kind', '-updated_at')

    def get_serializer_context(self):
        # A new document's type is checked, and its file taken, against the project it is made on.
        context = super().get_serializer_context()
        if self.action == 'create':
            context['project'] = self._requested_project()
        return context

    def _requested_project(self):
        """The project a new document is made on, by `project_id`, when the caller may write its docs."""
        project_id = str(self.request.data.get('project_id') or '')
        if not UuidText.is_valid(project_id):
            return None
        return ProjectAccess.projects_for(self.request.user).filter(id=project_id).first()

    def perform_create(self, serializer):
        if not self.request.data.get('project_id'):
            raise ValidationError({'project_id': 'Required.'})
        project = self._requested_project()
        if project is None:
            raise NotFound('Project not found.')
        kind = serializer.validated_data.get('kind')
        # Canonical kinds are single-slot per project; point the author
        # at the existing one to edit instead of a duplicate-key 500.
        if kind and kind not in MULTI_INSTANCE_KINDS and (project.documents.filter(kind=kind).exists()):
            raise ValidationError(
                {
                    'kind': (
                        f'A {DocumentKind(kind).label} doc already exists for this project — edit that one instead.'
                    ),
                }
            )
        # The page a new doc is written on names its id first, for its chat's teammate to save it under too: either
        # writer saving first makes it, and the other's save finds it.
        requested = str(self.request.data.get('id') or '')
        chosen = (
            {'id': requested}
            if UuidText.is_valid(requested) and not ProjectDocument.objects.filter(pk=requested).exists()
            else {}
        )
        self._save_read_by_writer(
            serializer,
            project=project,
            created_by_user=self.request.user,
            created_by_agent_slug='',
            **chosen,
        )

    def perform_update(self, serializer):
        # Editing a doc makes the editor its author. `kind` is immutable
        # on edit: changing it could collide with another canonical slot.
        # `format` too: its content is in that type's shape.
        self._save_read_by_writer(
            serializer,
            kind=serializer.instance.kind,
            format=serializer.instance.format,
            created_by_user=self.request.user,
            created_by_agent_slug='',
        )

    def _save_read_by_writer(self, serializer, **fields) -> None:
        """Saves the doc read by whoever wrote it, in one step, so the news of the save goes out with it read and their
        page does not read it again as unread."""
        with transaction.atomic():
            serializer.save(**fields)
            serializer.instance.mark_read(self.request.user)

    @extend_schema(
        request=None,
        responses={200: ProjectDocumentSerializer},
    )
    @action(detail=True, methods=['post'], url_path='mark-read')
    def mark_read(
        self,
        request: Request,
        pk: str | None = None,
    ) -> Response:
        """Stamp the caller's read receipt. Idempotent — repeat calls
        bump the timestamp to now, keeping the doc marked read across
        any future updates the agent posts."""
        doc = self.get_object()
        doc.mark_read(request.user)
        doc = self.get_queryset().get(pk=doc.pk)
        return Response(
            ProjectDocumentSerializer(
                doc,
                context={'request': request},
            ).data,
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY, required=True, description='The project whose docs to list.'
            )
        ],
        responses={200: DocLibrarySerializer},
    )
    @action(detail=False, methods=['get'], url_path='library', pagination_class=None, filter_backends=[])
    def library(self, request: Request) -> Response:
        """Every doc the project has, in one read."""
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        project = (
            ProjectAccess.projects_for(request.user).filter(id=project_id).first()
            if UuidText.is_valid(project_id)
            else None
        )
        if project is None:
            raise NotFound('Project not found.')
        library = {'documents': self.get_queryset().filter(project=project)}
        return Response(DocLibrarySerializer(library, context=self.get_serializer_context()).data)

    @extend_schema(
        request=UploadDocumentsInputSerializer,
        responses={201: ProjectDocumentSerializer(many=True)},
    )
    @action(detail=False, methods=['post'], url_path='upload', pagination_class=None, filter_backends=[])
    def upload(self, request: Request) -> Response:
        """Keep files already put in the bucket as the project's docs, one each, as they are."""
        from apps.uploads.exceptions import UploadRefused

        data = UploadDocumentsInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        project = ProjectAccess.projects_for(request.user).filter(id=data.validated_data['project_id']).first()
        if project is None:
            raise NotFound('Project not found.')
        try:
            documents = DocumentUploads().add(
                user=request.user,
                project=project,
                upload_ids=data.validated_data['upload_ids'],
            )
        except UploadRefused as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        added = self.get_queryset().filter(pk__in=[doc.pk for doc in documents])
        return Response(
            ProjectDocumentSerializer(added, many=True, context={'request': request}).data,
            status=201,
        )

    @extend_schema(
        request=ReplaceDocumentFileInputSerializer,
        responses={200: ProjectDocumentSerializer},
    )
    @action(detail=True, methods=['post'], url_path='replace-file')
    def replace_file(self, request: Request, pk: str | None = None) -> Response:
        """Swap an uploaded doc's file for one already put in the bucket."""
        from apps.uploads.exceptions import UploadRefused

        doc = self.get_object()
        if not doc.file:
            raise ValidationError({'detail': 'Only an uploaded doc has a file to replace.'})
        data = ReplaceDocumentFileInputSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        try:
            DocumentUploads().replace(user=request.user, document=doc, upload_id=data.validated_data['upload_id'])
        except UploadRefused as exc:
            raise ValidationError({'detail': str(exc)}) from exc
        return Response(
            ProjectDocumentSerializer(self.get_queryset().get(pk=doc.pk), context={'request': request}).data
        )

    @extend_schema(
        responses={200: ProjectDocumentKindSerializer(many=True)},
    )
    @action(detail=False, methods=['get'], url_path='kinds')
    def kinds(self, request: Request) -> Response:
        """The canonical document slots, in display order. The FE
        uses this to render the empty-state list on the docs page —
        each kind shows up with its label whether or not a row
        exists yet."""
        rows = [
            {'kind': kind, 'label': DocumentKind(kind).label}
            for kind in DOCUMENT_KIND_ORDER
            if kind != DocumentKind.OTHER
        ]
        return Response(rows)
