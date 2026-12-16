"""`ArtifactChats` — the chats asked from inside an artifact: one per person and artifact, a plain chat with the agent
that is never listed or shown. What is asked there is done in the artifact, its comments answered in their threads; what
could not be done is told there too."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db import IntegrityError, transaction
from django.db.models import Exists, OuterRef

from apps.sprints.models import ProjectSession, TaskMessage, TaskRun, TaskRunState
from apps.sprints.models.task_run import LIVE_RUN_STATES
from apps.sprints.services.chats.artifact_agent_turn import ArtifactAgentTurn
from apps.sprints.services.chats.artifact_ask_failures import ArtifactAskFailures
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.session_kinds import SessionKinds
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.utils.enums import ProjectSessionKind

if TYPE_CHECKING:
    from apps.projects.models import ProjectDocument

__all__ = ['ARTIFACT_VIEW', 'ArtifactChats']

#: The page a message asked from inside an artifact is sent from.
ARTIFACT_VIEW = 'artifact'


class ArtifactChats:
    FAILED = 'the agent stopped before it finished. Ask again to try once more.'

    def __init__(
        self, sessions: ProjectSessionService | None = None, failures: ArtifactAskFailures | None = None
    ) -> None:
        self._sessions = sessions or ProjectSessionService()
        self._failures = failures or ArtifactAskFailures()

    def ask(self, document: ProjectDocument, user: Any, body: str) -> TaskMessage:
        """`body` sent in the person's chat for the artifact, started when they have none, the artifact named. A
        refusal is told in the threads waiting on it, then raised."""
        session = self.of(document, user)
        try:
            message = self._sessions.send(
                session, author=user, body=body, view={'kind': ARTIFACT_VIEW, 'doc': str(document.pk)}
            )
        except TaskMutationError as refused:
            self._failures.report(document, user, str(refused), agent_slug=session.agent_slug, announce=False)
            raise
        ArtifactAgentTurn.started(document, waiting=True)
        return message

    def ended(self, run: TaskRun) -> None:
        """A turn in a hidden chat ended: the artifact stops showing the agent at work unless another run carries on,
        and a failed one is told where it was asked, as nothing else shows it."""
        session = run.session
        if session.artifact is None:
            return
        if not self._carried_on(run):
            ArtifactAgentTurn.ended(session.artifact)
        if run.state == TaskRunState.FAILED:
            reason = run.message or self.FAILED
            self._failures.report(session.artifact, session.user, reason, agent_slug=session.agent_slug, announce=True)

    @staticmethod
    def moved(run: TaskRun) -> None:
        """A turn in a hidden chat moved while still live: the artifact hears whether it waits for a machine or runs."""
        if run.session.artifact is not None:
            ArtifactAgentTurn.started(run.session.artifact, waiting=run.state == TaskRunState.QUEUED)

    @classmethod
    def agent_working(cls) -> Exists:
        """Whether the agent is in the middle of a turn asked from inside each artifact of a query, for an artifact
        opened mid-turn to show it at work."""
        return Exists(cls._turns().filter(state__in=LIVE_RUN_STATES))

    @classmethod
    def agent_waiting(cls) -> Exists:
        """Whether that turn is still waiting to start, a machine not yet free for it."""
        return Exists(cls._turns().filter(state=TaskRunState.QUEUED))

    @staticmethod
    def _turns():
        """The turns asked from inside the artifact an outer query is on."""
        return TaskRun.objects.filter(session__artifact=OuterRef('pk'), session__hidden=True)

    @staticmethod
    def _carried_on(run: TaskRun) -> bool:
        return TaskRun.objects.filter(session_id=run.session_id, state__in=LIVE_RUN_STATES).exclude(pk=run.pk).exists()

    @staticmethod
    def of(document: ProjectDocument, user: Any) -> ProjectSession:
        """The person's live chat for the artifact; two first asks at once still share one."""
        kind = ProjectSessionKind.AGENT
        try:
            with transaction.atomic():
                session, _ = ProjectSession.objects.get_or_create(
                    artifact=document,
                    user=user,
                    deleted_at__isnull=True,
                    defaults={
                        'project_id': document.project_id,
                        'kind': kind,
                        'agent_slug': SessionKinds.of(kind).teammate,
                        'hidden': True,
                    },
                )
        except IntegrityError:
            session = ProjectSession.objects.get(artifact=document, user=user, deleted_at__isnull=True)
        return session

    def stop(self, document: ProjectDocument) -> None:
        """Stops every turn the agent is taking on what was asked from inside the artifact, whoever asked: what it
        has written stays."""
        live = ProjectSession.objects.filter(
            artifact=document, deleted_at__isnull=True, runs__state__in=LIVE_RUN_STATES
        ).distinct()
        for session in live:
            self._sessions.stop(session)

    def close(self, document: ProjectDocument) -> None:
        """Its chats end with it, their sandboxes taken away."""
        for session in ProjectSession.objects.filter(artifact=document, deleted_at__isnull=True):
            self._sessions.delete(session)
