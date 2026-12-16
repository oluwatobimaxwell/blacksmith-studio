"""Read shape for a project membership row plus the assign input."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema_field
from rest_framework import serializers

from apps.organizations.disciplines import Disciplines
from apps.projects.models import Archetype, ProjectMembership, Specialization
from apps.users.serializers import UserBriefSerializer


@extend_schema_field(serializers.CharField())
class HeldDisciplineField(serializers.Field):
    """The discipline a membership holds, read from the whole row: its key, or with `as_label=True` its label; '' for none."""

    def __init__(self, *, as_label: bool = False, **kwargs):
        self._label = as_label
        super().__init__(source='*', read_only=True, **kwargs)

    def to_representation(self, membership: ProjectMembership) -> str:
        if self._label:
            return Disciplines.label_of(membership, membership.project)
        discipline = Disciplines.of(membership, membership.project)
        return discipline.key if discipline else ''


class ProjectMembershipSerializer(serializers.ModelSerializer):
    user = UserBriefSerializer(read_only=True)
    # The roster shows people their teammates' emails — same-team
    # context, unlike the general `UserBrief` which omits it.
    email = serializers.EmailField(source='user.email', read_only=True)
    is_owner = serializers.SerializerMethodField()
    discipline = HeldDisciplineField()
    discipline_label = HeldDisciplineField(as_label=True)

    class Meta:
        model = ProjectMembership
        fields = [
            'id',
            'user',
            'email',
            'archetype',
            'specialization',
            'discipline',
            'discipline_label',
            'onboarding_completed_at',
            'is_owner',
            'created_at',
        ]
        read_only_fields = fields

    def get_is_owner(self, obj: ProjectMembership) -> bool:
        return obj.user_id == obj.project.user_id



class MemberDisciplineSerializer(serializers.Serializer):
    """A discipline a member may hold, as the pickers offer it."""

    key = serializers.CharField()
    label = serializers.CharField()
    #: The engineering focus the discipline sets; '' for a discipline that is not the code.
    focus = serializers.CharField()
    description = serializers.CharField()
    writes_code = serializers.BooleanField()


class MemberDisciplineField(serializers.CharField):
    """A discipline's key, checked when it arrives against the disciplines the project's workspace offers (its `organization_id`
    in the serializer's context) rather than listed in the schema, as each workspace has its own."""

    def to_internal_value(self, data):
        key = super().to_internal_value(data)
        if not Disciplines.of_workspace(self.context.get('organization_id')).offers(key):
            raise serializers.ValidationError('That discipline is not offered here.')
        return key


class MemberDisciplineChangeSerializer(serializers.Serializer):
    discipline = MemberDisciplineField()


class AssignProjectMemberSerializer(serializers.Serializer):
    user_id = serializers.IntegerField()


class MembershipSetupSerializer(serializers.Serializer):
    """The join ceremony's two questions. Optional, like project
    creation: an account that already carries a training identity
    answers them by default."""

    archetype = serializers.ChoiceField(
        choices=Archetype.choices, required=False,
    )
    specialization = serializers.ChoiceField(
        choices=Specialization.choices, required=False,
    )
    # The Studio's question: what they do, engineering or not. Sets the focus when it is an engineering discipline.
    discipline = MemberDisciplineField(required=False)


class ProjectMemberCandidateSerializer(serializers.Serializer):
    """One assignable person for the owner's picker — an active org
    enrollment not yet on the project roster."""

    user_id = serializers.IntegerField(source='user.pk')
    name = serializers.SerializerMethodField()
    email = serializers.EmailField(source='user.email')

    def get_name(self, obj) -> str:
        user = obj.user
        full = f'{user.first_name} {user.last_name}'.strip()
        return full or user.email.split('@')[0]
