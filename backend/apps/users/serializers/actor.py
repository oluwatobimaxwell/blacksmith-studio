"""Compact + unified actor shapes — used everywhere a payload needs
to render a person or agent without the FE looking up the full
user record."""

from __future__ import annotations

from rest_framework import serializers

from utils.models import TeamMate

from apps.users.models import CustomUser
from apps.users.serializers._utils import (
    agent_persona,
    initials_from,
    user_display_name,
    user_initials,
)


class UserBriefSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()
    initials = serializers.SerializerMethodField()
    avatar_url = serializers.SerializerMethodField()

    class Meta:
        model = CustomUser
        fields = ['id', 'name', 'initials', 'avatar_url']
        read_only_fields = fields

    def get_name(self, obj: CustomUser) -> str:
        return user_display_name(obj)

    def get_initials(self, obj: CustomUser) -> str:
        return user_initials(obj)

    def get_avatar_url(self, obj: CustomUser) -> str:
        return obj.avatar_url


class ActorSerializer(serializers.Serializer):
    """Wraps a `TeamMate` so the FE renders one widget for users,
    agents, and the system without branching on `*_user` /
    `*_agent_slug` field pairs.

    Which of the two it names is `TeamMate`'s decision, not this
    one's: an agent's work carries the user it acted for, and naming
    that user is how the feed came to tell people they had written
    tickets the planner drafted overnight."""

    id = serializers.CharField(read_only=True)
    kind = serializers.CharField(read_only=True)
    name = serializers.CharField(read_only=True)
    initials = serializers.CharField(read_only=True)
    avatar_url = serializers.URLField(read_only=True, allow_blank=True)
    email = serializers.EmailField(read_only=True, allow_blank=True)
    role = serializers.CharField(read_only=True, allow_blank=True, help_text="An agent's role, such as Engineering Manager; blank for people.")

    def to_representation(self, instance: TeamMate):
        if not isinstance(instance, TeamMate) or not instance.is_set:
            return None
        # `kind` rather than a second opinion about precedence. A row
        # can carry both a user and an agent — that is what a tool
        # call records — and only one of the two did the thing.
        if instance.kind == 'agent':
            return self._agent_payload(instance)
        if instance.user is not None:
            return self._user_payload(instance)
        return self._system_payload(instance)

    @staticmethod
    def _user_payload(instance: TeamMate) -> dict:
        user = instance.user
        return {
            'id': instance.identifier,
            'kind': instance.kind,
            'name': user_display_name(user),
            'initials': user_initials(user),
            'avatar_url': user.avatar_url,
            'email': user.email or '',
            'role': '',
        }

    @staticmethod
    def _agent_payload(instance: TeamMate) -> dict:
        persona = agent_persona(instance.agent_slug)
        name = persona.name if persona else instance.agent_slug
        return {
            'id': instance.identifier,
            'kind': instance.kind,
            'name': name,
            'initials': initials_from(name or instance.agent_slug),
            'avatar_url': persona.image_url if persona else '',
            'email': (persona.email if persona else '') or '',
            'role': persona.role if persona else '',
        }

    @staticmethod
    def _system_payload(instance: TeamMate) -> dict:
        return {
            'id': instance.identifier,
            'kind': instance.kind,
            'name': instance.display_name,
            'initials': 'SY',
            'avatar_url': '',
            'email': '',
            'role': '',
        }
