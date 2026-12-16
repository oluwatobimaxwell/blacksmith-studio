"""`StepContext` — what every step of a run needs to know about its ticket."""

from __future__ import annotations

from typing import Any

from apps.sprints.services.actor import ActorContext

__all__ = ['StepContext']


class StepContext:
    """A run is about a ticket or a project session; each method answers for either, so a step never reaches for
    `run.task` itself."""

    @staticmethod
    def owner(run: Any) -> Any:
        """Who the session acts as and bills to: the ticket's owner, or the person in the session."""
        return run.task.assignee_user if run.task_id else run.session.user

    @staticmethod
    def project(run: Any) -> Any:
        return run.task.sprint.project if run.task_id else run.session.project

    @staticmethod
    def subject(run: Any) -> Any:
        """What its sandbox is kept for between messages: the ticket, or the session."""
        from apps.sprints.utils.subject_ids import subject_of

        return subject_of(run)

    @staticmethod
    def work(run: Any) -> Any:
        """What the writer reads a title, brief, code and branch from."""
        from apps.sprints.services.task_work.steps.session_work import SessionWork

        return SessionWork.for_subject(StepContext.subject(run))

    @staticmethod
    def actor(run: Any) -> ActorContext:
        """The teammate, acting for whoever owns the ticket. Pull requests
        are opened as the owner: GitHub refuses a verdict on a change its
        own reviewer opened, and the reviewer runs under the App install."""
        return ActorContext(user=StepContext.owner(run), agent_slug=run.agent_slug)

    @staticmethod
    def commit_message(task: Any) -> str:
        """The subject of the teammate's commits on the ticket."""
        return (f'{task.code}: {task.title}' if task.code else task.title)[:72]

    @staticmethod
    def identity_of(owner: Any, *, fallback: str) -> tuple[str, str]:
        """`owner`'s name and email for a commit, or the teammate's (`fallback`) with no owner."""
        from services.developer.implement.landing import COMMIT_EMAIL

        if owner is None or not owner.email:
            return fallback, COMMIT_EMAIL
        from apps.users.serializers._utils import user_display_name

        return user_display_name(owner) or owner.email, owner.email

    @staticmethod
    def pushed_before(run: Any) -> bool:
        """A run of this ticket or session pushed to its branch, or a pull
        request is open from it: the branch is carried on, never
        started again."""
        from apps.sprints.utils.subject_ids import branch_of, subject_of

        subject = subject_of(run)
        branch = branch_of(subject)
        if not branch:
            return False
        return bool(subject.github_pr_number) or subject.runs.filter(branch=branch).exclude(commit_sha='').exists()

    @staticmethod
    def teammate_name(run: Any) -> str:
        from apps.ai.agent_registry import agent_registry

        try:
            return agent_registry.get(run.agent_slug).persona.name
        except Exception:  # noqa: BLE001 — a name is not worth failing over
            return (run.agent_slug or 'A teammate').title()

    @staticmethod
    def conversation_of(run: Any) -> Any:
        """Where the run's replies are written: the ticket's thread, or the session's own."""
        if run.task_id:
            return StepContext.conversation_for(run.task)
        from apps.ai.models import Conversation, ConversationKind

        from apps.sprints.services.chats.session_kinds import SessionKinds

        session = run.session
        if session.conversation_id is None:
            session.conversation = Conversation.objects.create(
                project=session.project,
                kind=ConversationKind.PROJECT_SESSION,
                title=SessionKinds.of(session.kind).title,
                created_by_user=session.user,
                hidden=True,
            )
            session.save(update_fields=['conversation', 'updated_at'])
        return session.conversation

    @staticmethod
    def conversation_for(task: Any) -> Any:
        """The ticket's own thread, which already exists on any ticket
        somebody has talked about, so the run posts where the
        conversation about it already is."""
        from apps.ai.models import Conversation, ConversationKind

        existing = Conversation.objects.filter(
            task=task, kind=ConversationKind.TASK_CONTEXT,
        ).first()
        if existing is not None:
            return existing
        return Conversation.objects.create(
            task=task,
            project=task.sprint.project,
            kind=ConversationKind.TASK_CONTEXT,
            title=f'Context · {task.code or task.title}'[:200],
            created_by_user=task.assignee_user,
            hidden=True,
        )

    @staticmethod
    def ground(run: Any, kind: str, on_progress: Any = None) -> Any:
        """The ticket's own container, for a step that reads the code, or
        None when sandboxes are off and the step reads a tree beside the
        checkout instead."""
        from django.conf import settings

        if not settings.AGENT_SANDBOXES_ENABLED:
            return None
        from apps.sandboxes.services import SandboxGround

        return SandboxGround(subject=StepContext.subject(run), ref_id=str(run.pk), kind=kind, on_progress=on_progress)

