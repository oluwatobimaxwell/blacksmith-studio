from rest_framework import serializers

from utils.instance import Instance
from utils.timezones import is_valid_zone

from apps.organizations.enums import OrganizationKind
from apps.organizations.models import Organization


def _validate_timezone(value: str) -> str:
    """Accept a blank string ("unknown") or a resolvable IANA name;
    reject anything else so a typo can't silently schedule an org's
    overnight run in the wrong wave."""
    candidate = (value or '').strip()
    if candidate and not is_valid_zone(candidate):
        raise serializers.ValidationError(f'Unknown timezone: {candidate!r}.')
    return candidate


class OrganizationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Organization
        fields = [
            'id', 'name', 'slug', 'kind', 'billing_email', 'timezone',
            'interview_required',
            'archived_at', 'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'slug', 'kind', 'archived_at', 'created_at', 'updated_at',
        ]


class CreateOrganizationSerializer(serializers.Serializer):
    """A new workspace. A personal one needs nothing more: its name and
    billing email come from its owner."""

    kind = serializers.ChoiceField(choices=OrganizationKind.choices, default=OrganizationKind.SCHOOL)
    name = serializers.CharField(max_length=200, required=False, allow_blank=True, default='')
    billing_email = serializers.EmailField(required=False, allow_blank=True, default='')

    def validate_kind(self, kind: str) -> str:
        if not Instance.offers_kind(kind):
            raise serializers.ValidationError('This kind of workspace is not offered here.')
        return kind

    def validate(self, attrs: dict) -> dict:
        if attrs['kind'] != OrganizationKind.PERSONAL:
            if not attrs['name'].strip():
                raise serializers.ValidationError({'name': ['Give the workspace a name.']})
            if not attrs['billing_email']:
                raise serializers.ValidationError({'billing_email': ['Where should invoices go?']})
        return attrs


class UpdateOrganizationSerializer(serializers.Serializer):
    """PATCH body — only fields safely editable by Owner/Admin."""
    name = serializers.CharField(max_length=200, required=False)
    billing_email = serializers.EmailField(required=False)
    timezone = serializers.CharField(
        max_length=64, required=False, allow_blank=True,
        validators=[_validate_timezone],
    )
    interview_required = serializers.BooleanField(required=False)
