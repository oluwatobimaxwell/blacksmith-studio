from __future__ import annotations

from rest_framework import serializers

from apps.previews.enums import PreviewState
from apps.previews.serializers.preview_link import PreviewLinkSerializer
from apps.previews.serializers.preview_release import PreviewReleaseSerializer
from apps.previews.serializers.preview_size import PreviewSizeSerializer

__all__ = ['PreviewSerializer']


class PreviewSerializer(serializers.Serializer):
    """Not a `ModelSerializer`: a project with no preview yet still has
    a card, and it says whether one can be made."""

    available = serializers.BooleanField()
    reason = serializers.CharField(allow_blank=True)
    blocked_by = serializers.ChoiceField(
        choices=[('', 'Nothing'), ('project', 'The project'), ('plan', 'The plan')],
        help_text='What stops a deploy: the project, which cannot have a preview, or the plan, for now.',
    )
    plan_block = serializers.ChoiceField(
        choices=[
            ('', 'None'), ('live_previews', 'Every live preview in use'), ('plan_needed', 'No plan yet'),
            ('trial_ended', 'Trial ended'), ('past_due', 'Payment overdue'), ('restricted', 'Not shown to this reader'),
        ],
        help_text="Which plan block, for someone who can manage the workspace's billing; `restricted` otherwise.",
    )
    state = serializers.ChoiceField(choices=PreviewState.choices)
    url = serializers.CharField(allow_blank=True)
    hostname = serializers.CharField(allow_blank=True)
    links = PreviewLinkSerializer(many=True)
    branch = serializers.CharField(allow_blank=True)
    auto_deploy = serializers.BooleanField()
    can_manage = serializers.BooleanField()
    idle_minutes = serializers.IntegerField(help_text='Minutes without a deploy or a visit before it sleeps.')
    size = PreviewSizeSerializer(allow_null=True, help_text="None when the workspace has no plan.")
    database = serializers.ChoiceField(choices=[('postgres', 'PostgreSQL')])
    database_bytes = serializers.IntegerField(help_text='At the last nightly check.')
    live_release = PreviewReleaseSerializer(allow_null=True)
    latest_release = PreviewReleaseSerializer(allow_null=True)
    last_deployed_at = serializers.DateTimeField(allow_null=True)
