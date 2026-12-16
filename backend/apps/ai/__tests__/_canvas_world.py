"""A project whose thread can draw views, for the tests of filing them."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APIClient

from apps.ai.agent_slugs import AgentSlug
from apps.ai.framework.runner import MessagePersister
from apps.ai.models import AgentRun, Conversation, ConversationKind, ConversationParticipant, MessageCanvas
from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.sprints.models import Sprint, SprintStatus, Task, TaskStatus
from apps.users.models import CustomUser

__all__ = ['HTML', 'CanvasAttachmentWorld', 'canvas_block']

HTML = (
    '<!DOCTYPE html><html><head><style>'
    '.node{fill:var(--canvas-accent);stroke:var(--canvas-border)}'
    '.label{font-size:12px;fill:var(--canvas-ink)}'
    '.edge{stroke:var(--canvas-muted);stroke-width:1.5}'
    '</style></head><body>'
    '<svg viewBox="0 0 200 80"><rect class="node" width="60" height="30"/>'
    '</svg></body></html>'
)


def canvas_block(block_id: str = 'toolu_1', **extra) -> dict:
    return {
        'type': 'tool_use',
        'id': block_id,
        'name': 'render_canvas',
        'input': {
            'title': 'Service topology',
            'summary': 'How the pieces talk to each other',
            'html': HTML,
            **extra,
        },
    }


class CanvasAttachmentWorld(TestCase):
    """A project with a sprint, a task, and a thread that can draw."""

    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='ada@example.com', password='x', first_name='Ada',
        )
        # `Project.save` mints the owner's membership and a personal org,
        # which is what `ProjectAccess.member_q` reads.
        self.project = Project.objects.create(
            user=self.user, name='Atlas',
            archetype=Archetype.STARTUP_SENIOR,
            specialization=Specialization.FULLSTACK,
            setup_path=SetupPath.NEW,
        )
        today = timezone.now().date()
        self.sprint = Sprint.objects.create(
            project=self.project, number=1, code='ATL', name='S1',
            status=SprintStatus.PLANNED,
            start_date=today, end_date=today + timedelta(days=14),
        )
        self.task = Task.objects.create(
            sprint=self.sprint, title='Wire the uploader',
            status=TaskStatus.TODO,
        )
        self.convo = Conversation.objects.create(
            kind=ConversationKind.ONE_TO_ONE, project=self.project,
        )
        ConversationParticipant.objects.create(
            conversation=self.convo, user=self.user,
        )
        self.run = AgentRun.objects.create(
            conversation=self.convo, agent_slug=AgentSlug.MAYA,
        )
        self.persister = MessagePersister(self.convo, self.run, self.user)

    def _draw(self, **extra) -> MessageCanvas:
        message = self.persister.append_assistant(
            [canvas_block(**extra)],
            stop_reason='tool_use', input_tokens=0, output_tokens=0,
        )
        return MessageCanvas.objects.get(message=message)

    def _client(self, user: CustomUser | None) -> APIClient:
        client = APIClient()
        if user is not None:
            client.force_authenticate(user=user)
        return client
