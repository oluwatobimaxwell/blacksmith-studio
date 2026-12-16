from drf_spectacular.utils import extend_schema
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.projects.models import ProjectTemplate
from apps.projects.serializers import ProjectTemplateSerializer

__all__ = ['ProjectTemplateViewSet']


@extend_schema(tags=['projects'])
class ProjectTemplateViewSet(ReadOnlyModelViewSet):
    """Read-only registry of starter templates apprentices can fork
    into their GitHub account during project setup."""

    serializer_class = ProjectTemplateSerializer
    permission_classes = [IsAuthenticated]
    queryset = ProjectTemplate.objects.filter(is_published=True)
