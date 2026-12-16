from __future__ import annotations

from uuid import UUID

from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import status, viewsets
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.projects.access import ProjectAccess

from apps.comments.filters import CommentFilter
from apps.comments.models import Comment
from apps.comments.serializers import (
    CommentSerializer,
    PostCommentInputSerializer,
    PostCommentResponseSerializer,
    UpdateCommentInputSerializer,
)
from apps.comments.services import CommentService
from apps.comments.subjects import (
    SubjectNotFound,
    UnknownSubjectType,
    subjects as subject_registry,
)


class CommentViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]
    filterset_class = CommentFilter
    service = CommentService()
    # No PUT — updates are always PATCH so the input serializer can
    # scope to `body` alone.
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    def get_serializer_class(self):
        if self.action == 'create':
            return PostCommentInputSerializer
        if self.action == 'partial_update':
            return UpdateCommentInputSerializer
        return CommentSerializer

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Comment.objects.none()
        _, subject_ct = self._resolve_subject()
        qs = (
            Comment.objects
            .filter(subject_type=subject_ct, subject_id=self._subject_id())
            .select_related('author_user', 'subject_type')
            .order_by('-created_at')
        )
        # Author-only writes — the 404 that a stranger's id triggers
        # doesn't leak whose row it is.
        if self.action in {'partial_update', 'destroy'}:
            qs = qs.filter(author_user=self.request.user)
        if 'include_deleted' not in self.request.query_params:
            qs = qs.filter(deleted_at__isnull=True)
        return qs

    @extend_schema(responses={201: PostCommentResponseSerializer})
    def create(self, request, *args, **kwargs):
        subject, subject_ct = self._resolve_subject()
        inp = PostCommentInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)

        result = self.service.post_comment(
            subject=subject,
            subject_type=subject_ct,
            subject_id=self._subject_id(),
            author=request.user,
            body=inp.validated_data['body'],
            target_agent_slug=(
                inp.validated_data.get('target_agent_slug') or None
            ),
        )
        payload = {
            'comment': CommentSerializer(result.comment).data,
            'agent_reply': (
                CommentSerializer(result.agent_reply).data
                if result.agent_reply else None
            ),
        }
        return Response(payload, status=status.HTTP_201_CREATED)

    @extend_schema(responses={200: CommentSerializer})
    def partial_update(self, request, *args, **kwargs):
        comment = self.get_object()
        inp = UpdateCommentInputSerializer(data=request.data, partial=True)
        inp.is_valid(raise_exception=True)
        if 'body' in inp.validated_data:
            comment.body = inp.validated_data['body']
            comment.edited_at = timezone.now()
            comment.save(update_fields=['body', 'edited_at', 'updated_at'])
        return Response(CommentSerializer(comment).data)

    def perform_destroy(self, instance: Comment) -> None:
        instance.deleted_at = timezone.now()
        instance.body = ''
        instance.save(update_fields=['deleted_at', 'body', 'updated_at'])

    def _resolve_subject(self):
        subject_type = self._subject_type()
        subject_id = self._subject_id()
        try:
            subject = subject_registry.resolve(subject_type, subject_id)
            subject_ct = subject_registry.content_type(subject_type)
        except UnknownSubjectType as exc:
            raise NotFound(str(exc)) from exc
        except SubjectNotFound as exc:
            raise NotFound(str(exc)) from exc

        project = subject.project()
        if project is None:
            raise PermissionDenied('Subject is not scoped to a project.')
        allowed = ProjectAccess.projects_for(self.request.user).filter(
            pk=project.pk,
        ).exists()
        if not allowed:
            raise PermissionDenied(
                'You cannot access comments on this subject.',
            )
        return subject, subject_ct

    def _subject_type(self) -> str:
        return self.kwargs['subject_type']

    def _subject_id(self) -> UUID:
        return self.kwargs['subject_id']
