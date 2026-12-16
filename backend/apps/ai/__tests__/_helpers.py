"""Fixtures shared by the canvas tests."""

from __future__ import annotations

from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.users.models import CustomUser

from apps.ai.agent_slugs import AgentSlug
from apps.ai.models import (
    AgentRun,
    Conversation,
    ConversationKind,
    ConversationParticipant,
)


def build_thread(email: str) -> tuple[CustomUser, Conversation, AgentRun]:
    """The smallest world a canvas can exist in: someone with a project,
    a conversation they take part in, and a run to attribute the
    assistant turn to."""
    user = CustomUser.objects.create_user(
        email=email, password='x', first_name='Ada',
    )
    project = Project.objects.create(
        user=user, name='Atlas',
        archetype=Archetype.STARTUP_SENIOR,
        specialization=Specialization.FULLSTACK,
        setup_path=SetupPath.NEW,
    )
    convo = Conversation.objects.create(
        kind=ConversationKind.ONE_TO_ONE, project=project,
    )
    ConversationParticipant.objects.create(conversation=convo, user=user)
    run = AgentRun.objects.create(
        conversation=convo, agent_slug=AgentSlug.MAYA,
    )
    return user, convo, run
