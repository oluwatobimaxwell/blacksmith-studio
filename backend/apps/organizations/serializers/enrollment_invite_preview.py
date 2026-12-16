"""What the invite page shows someone before they have an account: the
invite itself and what kind of workspace sent it, so the page can say
what they are agreeing to."""

from __future__ import annotations

from rest_framework import serializers

from apps.organizations.serializers.enrollment import EnrollmentSerializer
from apps.organizations.serializers.invite_preview_extras import InvitePreviewExtras


class EnrollmentInvitePreviewSerializer(EnrollmentSerializer):
    organization_kind = serializers.CharField(source='organization.kind', read_only=True)

    def get_fields(self) -> dict:
        return {**super().get_fields(), **InvitePreviewExtras.fields()}

    class Meta(EnrollmentSerializer.Meta):
        fields = [*EnrollmentSerializer.Meta.fields, 'organization_kind']
        read_only_fields = fields
