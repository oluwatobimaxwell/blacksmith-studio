"""Get-or-create a conversation by its natural identity per kind.

Each `ConversationKind` has a fingerprint that makes two conversations
"the same one":
  * `channel` — one per (project, topic).
  * `onboarding` / `kickoff` / `growth_review` — one per (user, project).
  * `one_to_one` with agents — one per (user, project, exact agent set).
  * `one_to_one` peer DM — one per (project, exact pair of users).
  * `group` — one per (user, project, exact agent set + human set).
  * `sprint_studio` — one per sprint, shared: whoever opens it
    joins the thread the rest of the team is already planning in.
  * `hiring` — one per (user, job, exact agent set), on the company's
    workspace rather than a project.

Given a fingerprint, this service either returns the matching row or
delegates creation to `AgentService.start_conversation` — the create
path stays in one place.
"""

from __future__ import annotations

from django.core.exceptions import ValidationError
from django.db import transaction

from apps.users.models import CustomUser

from apps.ai.models import Conversation, ConversationKind
from apps.ai.services.agent_service import AgentService
from apps.ai.services.conversation_scope import ConversationScope
from apps.ai.services.conversation_scopes import ConversationScopes


class ConversationLookupService:
    """Kind-aware get-or-create for `Conversation`."""

    def __init__(self, *, agent_service: AgentService | None = None) -> None:
        self._agent_service = agent_service or AgentService()

    @transaction.atomic
    def get_or_create(
        self,
        *,
        user: CustomUser,
        kind: str,
        agent_slugs: list[str] | None = None,
        project_id: str | None = None,
        extra_user_ids: list[str] | None = None,
        topic: str = '',
        title: str = '',
        sprint_id: str | None = None,
        task_id: str | None = None,
        organization_id: str | None = None,
        job_id: str | None = None,
    ) -> tuple[Conversation, bool]:
        ConversationKind(kind)
        agents = list(agent_slugs or [])
        extras = list(extra_user_ids or [])
        resolve = ConversationScopes.of(kind)
        if resolve is not None:
            project = None
            scope = resolve(
                user, organization_id=organization_id, job_id=job_id, agent_slugs=agents,
            )
        else:
            project = self._resolve_project(user, project_id)
            scope = self._resolve_scope(project=project, sprint_id=sprint_id, task_id=task_id)

        existing = self._find_existing(
            user=user,
            kind=kind,
            project=project,
            agent_slugs=agents,
            extra_user_ids=extras,
            topic=topic,
            scope=scope,
        )
        if existing is not None:
            return existing, False

        created = self._agent_service.start_conversation(
            user=user,
            kind=kind,
            agent_slugs=agents,
            project_id=project_id if project is not None else None,
            title=title or scope.title,
            topic=topic,
            extra_user_ids=extras or None,
        )
        scope.stamp(created)
        return created, True

    # ── kind dispatch ────────────────────────────────────────────────

    def _find_existing(
        self,
        *,
        user: CustomUser,
        kind: str,
        project,
        agent_slugs: list[str],
        extra_user_ids: list[str],
        topic: str,
        scope: 'ConversationScope',
    ) -> Conversation | None:
        if kind == ConversationKind.CHANNEL:
            return self._find_channel(
                project=project, topic=topic, scope=scope,
            )
        if kind == ConversationKind.ONE_TO_ONE and not agent_slugs:
            return self._find_peer_dm(
                user=user,
                project=project,
                extra_user_ids=extra_user_ids,
                scope=scope,
            )
        if kind in _SOLO_KINDS:
            return self._find_solo_per_project(
                user=user, kind=kind, project=project, scope=scope,
            )
        return self._find_by_roster(
            user=user,
            kind=kind,
            project=project,
            agent_slugs=agent_slugs,
            extra_user_ids=extra_user_ids,
            scope=scope,
        )

    # ── per-kind resolvers ───────────────────────────────────────────

    def _find_channel(
        self, *, project, topic: str, scope: 'ConversationScope',
    ) -> Conversation | None:
        cleaned = (topic or '').strip()
        if not cleaned:
            return None
        return (
            self._base_qs(
                kind=ConversationKind.CHANNEL, project=project, scope=scope,
            )
            .filter(topic=cleaned)
            .first()
        )

    def _find_solo_per_project(
        self, *, user: CustomUser, kind: str, project, scope: 'ConversationScope',
    ) -> Conversation | None:
        return (
            self._base_qs(kind=kind, project=project, scope=scope)
            .filter(participants__user=user)
            .first()
        )

    def _find_peer_dm(
        self,
        *,
        user: CustomUser,
        project,
        extra_user_ids: list[str],
        scope: 'ConversationScope',
    ) -> Conversation | None:
        if len(extra_user_ids) != 1:
            return None
        target_humans = frozenset({str(user.pk), str(extra_user_ids[0])})
        return self._first_matching_roster(
            candidates=self._candidates_for(
                user=user,
                kind=ConversationKind.ONE_TO_ONE,
                project=project,
                scope=scope,
            ),
            target_agents=frozenset(),
            target_humans=target_humans,
        )

    def _find_by_roster(
        self,
        *,
        user: CustomUser,
        kind: str,
        project,
        agent_slugs: list[str],
        extra_user_ids: list[str],
        scope: 'ConversationScope',
    ) -> Conversation | None:
        target_agents = frozenset(agent_slugs)
        target_humans = frozenset({str(user.pk), *(str(x) for x in extra_user_ids)})
        return self._first_matching_roster(
            candidates=self._candidates_for(
                user=user, kind=kind, project=project, scope=scope,
            ),
            target_agents=target_agents,
            target_humans=target_humans,
        )

    # ── roster comparison ───────────────────────────────────────────

    def _candidates_for(
        self, *, user: CustomUser, kind: str, project, scope: 'ConversationScope',
    ):
        """Conversations of `kind` on `project` that the caller is in.
        Prefetches participants so the roster comparison stays in-memory
        (one query total, no N+1)."""
        return (
            self._base_qs(kind=kind, project=project, scope=scope)
            .filter(participants__user=user)
            .prefetch_related('participants')
        )

    @staticmethod
    def _first_matching_roster(
        *, candidates, target_agents: frozenset, target_humans: frozenset,
    ) -> Conversation | None:
        for convo in candidates:
            agents = frozenset(
                p.agent_slug for p in convo.participants.all() if p.agent_slug
            )
            humans = frozenset(
                str(p.user_id) for p in convo.participants.all() if p.user_id
            )
            if agents == target_agents and humans == target_humans:
                return convo
        return None

    # ── shared helpers ───────────────────────────────────────────────

    @staticmethod
    def _base_qs(*, kind: str, project, scope: 'ConversationScope'):
        return (
            Conversation.objects
            .filter(kind=kind, project=project, **scope.filters)
            .distinct()
        )

    @staticmethod
    def _resolve_scope(
        *, project, sprint_id: str | None, task_id: str | None,
    ) -> ConversationScope:
        """Resolve the work a thread is about, within the caller's own
        project.

        Re-resolved rather than trusted: the ids arrive from a client,
        and a thread scoped to another project's sprint would be a
        conversation filed where its participants cannot see it. An id
        that does not resolve is treated as no scope at all — the
        caller gets the ordinary thread rather than a 500.
        """
        if project is None or not (sprint_id or task_id):
            return ConversationScope()
        from apps.sprints.models import Sprint, Task

        try:
            if task_id:
                task = Task.objects.filter(
                    pk=task_id, sprint__project=project,
                ).select_related('sprint').first()
                return ConversationScope(task=task) if task else ConversationScope()
            sprint = Sprint.with_backlog.filter(pk=sprint_id, project=project).first()
            return ConversationScope(sprint=sprint) if sprint else ConversationScope()
        except (ValidationError, ValueError):
            return ConversationScope()

    @staticmethod
    def _resolve_project(user: CustomUser, project_id: str | None):
        if not project_id:
            return None
        from apps.projects.access import ProjectAccess
        from apps.projects.models import Project

        from apps.ai.services.exceptions import ConversationAccessDenied

        try:
            return ProjectAccess.get_project(user, project_id)
        except Project.DoesNotExist as exc:
            raise ConversationAccessDenied(
                f'Project {project_id} does not exist or is not yours.',
            ) from exc


_SOLO_KINDS = frozenset({
    ConversationKind.ONBOARDING,
    ConversationKind.KICKOFF,
    ConversationKind.GROWTH_REVIEW,
})
