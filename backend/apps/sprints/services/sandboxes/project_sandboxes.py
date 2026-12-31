"""`ProjectSandboxes` — the sandboxes running for a project or a whole workspace, and how full its machines are."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from django.db.models import Prefetch, Q

from apps.ai.utils.agent_identity import agent_name_or
from apps.projects.access import ProjectAccess
from apps.sandboxes.enums import LIVE_SANDBOX_STATES
from apps.sandboxes.models import Sandbox, SandboxOperation
from apps.sprints.flow.services.sandbox_capacity import SandboxCapacity
from apps.sprints.models import LIVE_RUN_STATES, TaskRun
from apps.sprints.models.enums import SandboxScope
from apps.sprints.services.sandboxes.sandbox_say import SandboxSay

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

__all__ = ['ProjectSandboxes']


class ProjectSandboxes:
    """What a chat waiting for a machine opens: each sandbox up or coming up for its project, for the workspace's other
    projects, or for all of them, as `scope` asks; what each runs and for whom, whether something works in it, and
    whether the reader may free it. Only projects the reader can open are listed. The workspace's count beside them,
    since its machines are shared by all its projects."""

    def snapshot(
        self, *, user: 'CustomUser', project: 'Project', scope: str = SandboxScope.PROJECT,
    ) -> dict[str, Any]:
        return self._snapshot(user, project.organization_id, self._where(user, project, scope))

    def workspace(self, *, user: 'CustomUser', organization_id: Any) -> dict[str, Any]:
        """Every sandbox of the workspace's projects the reader can open, for its settings."""
        reachable = ProjectAccess.projects_for(user).filter(organization_id=organization_id)
        return self._snapshot(user, organization_id, Q(project__in=reachable.values('pk')))

    def _snapshot(self, user: 'CustomUser', organization_id: Any, where: Q) -> dict[str, Any]:
        records = list(
            Sandbox.objects.filter(where, state__in=LIVE_SANDBOX_STATES)
            .select_related('project', 'task', 'task__assignee_user', 'session', 'session__user')
            .prefetch_related(Prefetch(
                'operations',
                queryset=SandboxOperation.objects.filter(ended_at__isnull=True).order_by('created_at'),
                to_attr='open_leases',
            ))
            .order_by('-last_used_at'),
        )
        runs = self._live_runs(records)
        say = SandboxSay(user)
        in_use = Sandbox.objects.filter(
            project__organization_id=organization_id, state__in=LIVE_SANDBOX_STATES,
        ).count()
        limit = SandboxCapacity().limit()
        return {
            'in_use': in_use,
            'limit': limit,
            'allowance': SandboxCapacity.allowance(),
            'is_full': limit is not None and in_use >= limit,
            'sandboxes': [self._row(record, runs.get(self._subject_key(record)), say) for record in records],
        }

    @staticmethod
    def _where(user: 'CustomUser', project: 'Project', scope: str) -> Q:
        if scope == SandboxScope.PROJECT:
            return Q(project=project)
        reachable = ProjectAccess.projects_for(user).filter(organization_id=project.organization_id)
        if scope == SandboxScope.OTHERS:
            reachable = reachable.exclude(pk=project.pk)
        return Q(project__in=reachable.values('pk'))

    @classmethod
    def _row(cls, record: Sandbox, run: TaskRun | None, say: SandboxSay) -> dict[str, Any]:
        lease = SandboxSay.lease(record)
        refusal = say.refusal(record, run)
        agent_slug = run.agent_slug if SandboxSay.is_turn(run) else ''
        return {
            'id': record.pk,
            'name': record.container_name,
            'project_id': record.project_id,
            'project_name': record.project.name,
            'state': record.state,
            'is_busy': SandboxSay.is_busy(record, run),
            'busy_with': lease.kind if lease is not None else None,
            'busy_since': lease.created_at if lease is not None else None,
            **cls._holder(record),
            'agent_slug': agent_slug,
            'agent_name': agent_name_or(agent_slug, 'The agent') if agent_slug else '',
            'last_used_at': record.last_used_at,
            'can_free': not refusal,
            'free_refusal': refusal,
        }

    @staticmethod
    def _holder(record: Sandbox) -> dict[str, Any]:
        """The chat or ticket it runs for, and its owner; neither for the project's own (a scan, a base build)."""
        if record.session_id:
            session = record.session
            return {
                'holder_kind': 'chat', 'holder_id': session.pk, 'holder_code': '',
                'holder_title': session.title or 'Untitled chat', 'owner_name': session.user.first_name,
            }
        if record.task_id:
            task = record.task
            return {
                'holder_kind': 'ticket', 'holder_id': task.pk, 'holder_code': task.code or '',
                'holder_title': task.title or '',
                'owner_name': task.assignee_user.first_name if task.assignee_user_id else '',
            }
        return {'holder_kind': 'project', 'holder_id': None, 'holder_code': '', 'holder_title': '', 'owner_name': ''}

    @classmethod
    def _live_runs(cls, records: list[Sandbox]) -> dict[tuple[str, Any], TaskRun]:
        """Each chat's or ticket's live run, by `_subject_key`: one query for them all."""
        tasks = [record.task_id for record in records if record.task_id]
        sessions = [record.session_id for record in records if record.session_id]
        if not tasks and not sessions:
            return {}
        runs = TaskRun.objects.filter(state__in=LIVE_RUN_STATES).filter(
            Q(task_id__in=tasks) | Q(session_id__in=sessions),
        )
        return {('task', run.task_id) if run.task_id else ('session', run.session_id): run for run in runs}

    @staticmethod
    def _subject_key(record: Sandbox) -> tuple[str, Any]:
        return ('task', record.task_id) if record.task_id else ('session', record.session_id)
