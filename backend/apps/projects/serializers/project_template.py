from rest_framework import serializers

from apps.projects.models import ProjectTemplate

__all__ = ['ProjectTemplateSerializer']


class ProjectTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProjectTemplate
        fields = [
            'id',
            'name',
            'slug',
            'description',
            'stack',
            'source_repo_full_name',
            'logo_url',
            'display_order',
        ]
        read_only_fields = fields
