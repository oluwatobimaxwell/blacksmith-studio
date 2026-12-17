"""`TaskViewSet` — read + status-transition + assignee + delete.

Create and full update stay agent-only and go through
`apps.teammates.agents.__shared__.sprint_tools.*`. The apprentice-driven
surface here covers what a human on the project naturally owns:
change status (drag a card across the board, mark blocked, mark
done, cancel), reassign to a teammate, delete a task outright, and
read the audit trail. Comments live in `TaskCommentViewSet` and stay
fully user-driven.

Cancelling is not a separate endpoint — `cancelled` is a status, so
it rides the existing `transition` action and is undone the same
way. Deleting is `DELETE /tasks/{id}/` and is final.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAdminUser, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.mixins import DestroyModelMixin
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.github.services.task_pr_lookup import TaskPrLookup
from apps.projects.access import ProjectAccess

from apps.projects.project_extras import ProjectExtras
from apps.sprints.views.mixins import ActivityFeedMixin
from apps.sprints.views.task_branch_file_save import TaskBranchFileSaveMixin
from apps.sprints.views.task_chat import TaskChatMixin
from apps.sprints.views.task_branch_files import TaskBranchFilesMixin
from apps.sprints.views.task_domain import TaskDomainMixin
from apps.sprints.views.task_sandbox_rebuild import TaskSandboxRebuildMixin
from apps.sprints.views.task_branch_sync import TaskBranchSyncMixin
from apps.sprints.views.task_move import TaskMoveMixin
from apps.sprints.views.task_reopen import TaskReopenMixin
from apps.sprints.views.task_usage import TaskUsageMixin
from apps.sprints.views.task_file_change import TaskFileChangeMixin
from apps.sprints.views.task_messages import TaskMessagesMixin
from apps.sprints.views.task_mine import TaskMineMixin
from apps.sprints.views.task_pr_status import TaskPrStatusMixin
from apps.sprints.views.task_questions import TaskQuestionsMixin
from apps.sprints.views.task_pushes import TaskPushesMixin
from apps.sprints.views.task_pr_files import TaskPrFilesMixin
from apps.sprints.views.task_code_review import TaskCodeReviewMixin
from apps.sprints.views.task_design_review import TaskDesignReviewMixin
from apps.sprints.views.task_qa import TaskQaMixin
from apps.sprints.views.task_run_output import TaskRunOutputMixin
from apps.sprints.views.task_sandboxes import TaskSandboxesMixin
from apps.sprints.views.task_agent_proposals import TaskAgentProposalsMixin
from apps.sprints.views.task_server_commands import TaskServerCommandsMixin
from apps.sprints.filters import TaskFilter
from apps.sprints.models import BOARD_STATUSES, Task
from apps.sprints.utils.task_ordering import TaskOrdering
from apps.sprints.serializers import (
    AssignTaskInputSerializer,
    AssignTeammateInputSerializer,
    CreateTaskBranchInputSerializer,
    CreateTaskBranchResponseSerializer,
    CreateTaskPrInputSerializer,
    CreateTaskPrResponseSerializer,
    LinkTaskGithubInputSerializer,
    TaskActivityEventSerializer,
    TaskRunSerializer,
    TaskPullRequestSerializer,
    TaskSerializer,
    TransitionTaskInputSerializer,
)
from apps.sprints.services import TaskMutationError, TaskRunService, TaskService, TaskUnlockService
from apps.sprints.services.chats.chat_privacy import ChatPrivacy
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.task_extras import TaskExtras
from apps.sprints.views.sprint import _actor_from_request

from apps.github.services.task_branch_service import (
    GithubNotConfigured,
    TaskBranchService,
)
from apps.github.services.task_pr_service import TaskPrService
from dataclasses import asdict
from clients.github import (
    GithubClientError,
    GithubEmptyRepoError,
    GithubForbiddenError,
    GithubNotFoundError,
    GithubValidationError,
)




@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'sprint_id', str, OpenApiParameter.QUERY,
                description='Tasks for this sprint only.',
                required=False,
            ),
            OpenApiParameter(
                'status', str, OpenApiParameter.QUERY,
                description=(
                    'Filter by task status. Without it, only board '
                    'statuses are returned — ask for `draft` or '
                    '`cancelled` explicitly to see them.'
                ),
                required=False,
            ),
            OpenApiParameter(
                'set_aside', bool, OpenApiParameter.QUERY,
                description=(
                    'Everything the board does not show: drafts '
                    'awaiting acceptance and cancelled work. The exact '
                    'complement of the board.'
                ),
                required=False,
            ),
        ],
    ),
)
class TaskViewSet(
    ActivityFeedMixin, TaskMineMixin, TaskDomainMixin, TaskBranchFilesMixin, TaskBranchFileSaveMixin, TaskChatMixin, TaskUsageMixin, TaskSandboxRebuildMixin, TaskBranchSyncMixin, TaskReopenMixin, TaskMoveMixin, TaskMessagesMixin, TaskFileChangeMixin, TaskQaMixin, TaskDesignReviewMixin, TaskCodeReviewMixin, TaskPrStatusMixin, TaskPushesMixin, TaskPrFilesMixin, TaskSandboxesMixin, TaskAgentProposalsMixin, TaskServerCommandsMixin, TaskQuestionsMixin,
    TaskRunOutputMixin, DestroyModelMixin, ReadOnlyModelViewSet,
):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = TaskFilter
    service = TaskService()

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Task.objects.none()
        qs = (
            Task.objects
            .filter(ProjectAccess.member_q(self.request.user, 'sprint__project'))
            .select_related(
                # The workspace too: its plan answers each card's review, and
                # loading it per card is a query each.
                'sprint', 'sprint__project', 'sprint__project__organization',
                *ProjectExtras.related('sprint__project'), 'assignee_user', 'created_by_user',
            )
            # The cards and the page show what each task waits on and
            # what waits on it: two queries for the lot.
            .prefetch_related('dependencies__depends_on', 'dependents__task')
            # Where "Open chat" goes: the person's studio chat on the ticket, in the same query.
            .annotate(chat_session_id=ProjectSessionService.latest_on_ticket(self.request.user, ProjectSessionKind.AGENT))
        )
        qs = TaskOrdering.ordered(qs)
        if self.action != 'list':
            # Detail routes resolve anything the caller can reach.
            # Narrowing here would make a cancelled task impossible to
            # fetch, un-cancel or delete — a one-way trip to a 404.
            return qs

        # One extra query for the whole page rather than one per card.
        # On the list only: every other action serialises a single task
        # or none, where the prefetch is a query spent on nothing. The
        # serializer reads the newest row off the prefetched list, so it
        # must not re-order or re-filter in Python, which would defeat the
        # prefetch.
        qs = qs.prefetch_related(*TaskExtras.prefetches())

        params = self.request.query_params
        if params.get('set_aside') in ('true', 'True', '1'):
            # `TaskFilter.filter_set_aside` takes the complement.
            return qs
        # The board is `BOARD_STATUSES` and nothing else, so it and the
        # drawer partition every task between them. A caller asking for
        # an off-board status by name still gets it — that's how the
        # kickoff review reads drafts back.
        if not params.get('status'):
            qs = qs.filter(status__in=BOARD_STATUSES)
        return qs

    def paginate_queryset(self, queryset):
        """Resolve the page's pull requests before it is serialized.

        `TaskSerializer` renders a PR status and a review verdict per
        row, and both were asking the database per task — forty extra
        queries for a twenty-task board. Done here rather than in
        `get_queryset` so it runs on the page actually being returned,
        not the whole sprint.
        """
        page = super().paginate_queryset(queryset)
        # Only when the page actually holds tasks. This override is
        # viewset-wide, and `activity` paginates `SprintEvent`s —
        # attaching PR data to those looked for `github_pr_number` on
        # a row that has never had one and 500'd the endpoint.
        if page is not None and queryset.model is Task:
            TaskPrLookup.attach(page)
        return page

    def perform_destroy(self, instance: Task) -> None:
        """Hard-delete. Unguarded by *status* by design — cancelling is
        the reversible option the UI leads with; this one is final, and
        so is reserved for project-management authority. The same
        capability rides on the serialized task as `can_delete`, so the
        button is only ever shown to someone this will accept."""
        ProjectAccess.require_can_manage_project(
            self.request.user, instance.sprint.project,
        )
        self.service.delete_task(
            actor=_actor_from_request(self.request), task=instance,
        )

    @extend_schema(
        request=TransitionTaskInputSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=['post'], url_path='transition')
    def transition(self, request: Request, pk: str | None = None) -> Response:
        """Apprentice-driven status change — drag-and-drop on the
        board, "mark blocked," "mark done." Full edits, assignment,
        and creation stay with the agents.

        `DoneGate` stands in front of `done`: did the work pass? An
        approved review round on the PR path, or a `completion_note` on
        the no-PR one. So does whatever hears `task_closing`.

        A refusal raises `DoneGateError`, reissued as a 400 with
        both `detail` and a machine-readable `reason` so the frontend
        can dispatch (open the completion-note dialog, prompt "wait
        for review", etc.).

        Returns the task and nothing else. An unmerged PR used to ride
        along here as an undeclared `merge_warning` key for a toast to
        read; the ticket says so on its own now, derived from
        `pull_request_status`, so the response no longer carries a
        field the schema never admitted to.
        """
        from apps.github.services.code_review import DoneGateError

        task = self.get_object()
        inp = TransitionTaskInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        try:
            updated = self.service.set_task_status(
                actor=_actor_from_request(request),
                task=task,
                status=inp.validated_data['status'],
                completion_note=inp.validated_data.get(
                    'completion_note', '',
                ),
            )
        except DoneGateError as exc:
            raise ValidationError(
                {'detail': exc.said, 'reason': exc.reason},
            ) from exc
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(
            TaskSerializer(
                updated, context=self.get_serializer_context(),
            ).data,
        )

    @extend_schema(request=None, responses={200: TaskSerializer})
    @action(detail=True, methods=['post'], url_path='restore')
    def restore(self, request: Request, pk: str | None = None) -> Response:
        """Pull a set-aside task back onto the board.

        One action for every way a task left it — un-archives, and
        moves an off-board status back to `TODO` — because the drawer
        offers one button and the apprentice does not know which of
        the two put it there.
        """
        task = self.get_object()
        try:
            restored = self.service.restore_task(
                actor=_actor_from_request(request), task=task,
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(
            TaskSerializer(
                restored, context=self.get_serializer_context(),
            ).data,
        )

    @extend_schema(request=None, responses={200: TaskSerializer})
    @action(detail=True, methods=['post'], url_path='unlock', permission_classes=[IsAuthenticated, IsAdminUser])
    def unlock(self, request: Request, pk: str | None = None) -> Response:
        """Staff: open a blueprint task ahead of its turn."""
        unlocked = TaskUnlockService().unlock_early(actor=_actor_from_request(request), task=self.get_object())
        return Response(TaskSerializer(unlocked, context=self.get_serializer_context()).data)

    @extend_schema(
        request=AssignTaskInputSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=['post'], url_path='assign')
    def assign(self, request: Request, pk: str | None = None) -> Response:
        """Reassign this task to a project member (or unassign it).

        Access: the queryset already filters to tasks whose project the
        caller is an active member of, so anyone who can see the task
        can reassign it. Accountability lives in the audit log, same
        pattern as `transition`.

        Body: `{user_id?: int}`. Omit or send `null` to unassign.
        Assigning requires the target to be an active member of the
        task's project — that keeps the picker honest and stops a
        stale FE payload from handing work to someone off the roster.
        Human recipients only; agent-to-agent handoffs stay on the AI
        tool surface.
        """
        from apps.projects.services.project_membership_service import ProjectMembershipService

        task = self.get_object()
        inp = AssignTaskInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        user_id = inp.validated_data.get('user_id')

        if user_id is not None:
            if ProjectMembershipService.off_roster(project_id=task.sprint.project_id, user_ids=[user_id]):
                raise ValidationError({
                    'user_id': (
                        'That person is not an active member of this '
                        'project.'
                    ),
                })

        try:
            updated = self.service.assign_task(
                actor=_actor_from_request(request),
                task=task,
                user_id=user_id,
                # This endpoint sets the owner. Passing the slug back
                # in is what keeps the teammate on the ticket, because
                # `assign_task` writes both columns and an omitted one
                # is an instruction to clear it.
                agent_slug=task.assignee_agent_slug,
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskSerializer(updated, context=self.get_serializer_context()).data)

    @extend_schema(
        request=AssignTeammateInputSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=['post'], url_path='teammate')
    def teammate(self, request: Request, pk: str | None = None) -> Response:
        """Put an agent on this task, or take it off.

        Separate from `assign` because it is a different question with
        a different rule: `assign` names who is accountable, this names
        who does the work, and only a professional project has the
        second kind of answer at all. Keeping them apart is also what
        lets each one leave the other's column alone.

        Body: `{agent_slug?: str}`. A slug names the agent, `""` takes
        the teammate off, and an empty body lets the ticket's domain
        decide. Either way the owner is left alone.
        """
        task = self.get_object()
        inp = AssignTeammateInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)

        try:
            updated = self.service.assign_teammate(
                actor=_actor_from_request(request),
                task=task,
                # `None` is "you pick", which is not the same as the
                # empty string, so the key's absence has to survive
                # this far rather than being defaulted away.
                agent_slug=inp.validated_data.get('agent_slug'),
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(
            TaskSerializer(
                updated, context=self.get_serializer_context(),
            ).data,
        )

    @extend_schema(responses={200: TaskRunSerializer})
    @action(detail=True, methods=['get'], url_path='run')
    def run(self, request: Request, pk: str | None = None) -> Response:
        """The ticket's latest run, or `204` when it has never had one.
        A turn is started by a message in the chat, not here."""
        task = self.get_object()
        service = TaskRunService()
        latest = service.latest_for(task)
        if latest is None:
            return Response(status=204)
        return Response(ChatPrivacy.run_for(request.user, latest))

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='run/stop')
    def stop_run(self, request: Request, pk: str | None = None) -> Response:
        """End the ticket's chat session: its reply is stopped, what it
        changed is pushed, and its sandbox is freed. A run still waiting
        for a machine, or setting its sandbox up, is taken away at once.
        The next message starts a new session, carried on from this one."""
        task = self._subject_to_decide(request)
        try:
            run = TaskRunService().stop(
                actor=_actor_from_request(request), task=task,
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ChatPrivacy.run_for(request.user, run))

    @extend_schema(responses={200: TaskRunSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='runs', pagination_class=None)
    def runs(self, request: Request, pk: str | None = None) -> Response:
        """Every turn of the ticket's chat so far, oldest first: whole for its owner, and where each stands for anyone
        else on the project."""
        task = self.get_object()
        # The kept steps in the same query: each turn draws them.
        # Not their outputs or files, which are read one at a time as a step is opened.
        runs = (
            task.runs.select_related('kept_trail', 'chat')
            .defer('kept_trail__outputs', 'kept_trail__files')
            .order_by('created_at')
        )
        return Response(ChatPrivacy.runs_for(request.user, runs))

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='run/interrupt')
    def interrupt_run(self, request: Request, pk: str | None = None) -> Response:
        """Stop the reply the teammate is giving; the chat session stays open."""
        try:
            run = TaskRunService().interrupt(
                task=self._subject_to_decide(request),
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ChatPrivacy.run_for(request.user, run))

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='run/retry')
    def retry_run(self, request: Request, pk: str | None = None) -> Response:
        """Ask again now for a machine for the run waiting for one."""
        try:
            run = TaskRunService().try_again(
                task=self._subject_to_decide(request),
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ChatPrivacy.run_for(request.user, run))

    @extend_schema(request=None, responses={202: None})
    @action(detail=True, methods=['post'], url_path='re-review')
    def re_review(self, request: Request, pk: str | None = None) -> Response:
        """Ask the reviewer to read this task's linked PR
        (`TaskService.trigger_pr_review`): a task not yet handed over
        moves to In review first. A closed PR / missing PR / empty
        diff refuses with 400 and posts the reviewer's comment."""
        task = self.get_object()
        try:
            self.service.trigger_pr_review(
                actor=_actor_from_request(request), task=task,
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(status=202)

    @extend_schema(
        request=LinkTaskGithubInputSerializer,
        responses={200: TaskSerializer},
    )
    @action(detail=True, methods=['post'], url_path='link-github')
    def link_github(self, request: Request, pk: str | None = None) -> Response:
        """Apprentice-driven GitHub metadata: attach a branch and/or a
        pull-request URL to the task, or pass `clear: true` to drop
        the link. Anything else on the task stays agent-only."""
        task = self.get_object()
        inp = LinkTaskGithubInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        clear = inp.validated_data.get('clear', False)
        try:
            if clear:
                updated = self.service.update_task(
                    actor=_actor_from_request(request),
                    task=task,
                    clear_github=True,
                )
            else:
                updated = self.service.update_task(
                    actor=_actor_from_request(request),
                    task=task,
                    github_branch=inp.validated_data.get('github_branch', ''),
                    github_pr_url=inp.validated_data.get('github_pr_url', ''),
                )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskSerializer(updated, context=self.get_serializer_context()).data)

    @extend_schema(
        request=CreateTaskBranchInputSerializer,
        responses={200: CreateTaskBranchResponseSerializer},
    )
    @action(detail=True, methods=['post'], url_path='create-branch')
    def create_branch(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        task = self.get_object()
        inp = CreateTaskBranchInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        branch = inp.validated_data['branch']
        from_branch = inp.validated_data.get('from_branch', '') or None
        service = TaskBranchService()
        try:
            result = service.create_or_link_branch(
                actor=_actor_from_request(request),
                task=task,
                branch_name=branch,
                from_branch=from_branch,
            )
        except GithubNotConfigured as exc:
            raise ValidationError({
                'detail': exc.said,
                'code': 'no_github',
            }) from exc
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        except GithubEmptyRepoError as exc:
            return Response(
                {'detail': exc.message, 'code': 'repo_empty'},
                status=400,
            )
        except GithubNotFoundError as exc:
            return Response(
                {'detail': exc.message, 'code': 'not_found'},
                status=404,
            )
        except GithubForbiddenError as exc:
            return Response(
                {'detail': exc.message, 'code': 'forbidden'},
                status=403,
            )
        except GithubValidationError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_validation'},
                status=400,
            )
        except GithubClientError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_error'},
                status=502,
            )

        return Response(
            CreateTaskBranchResponseSerializer({
                'task': result.task,
                'was_existing': result.was_existing,
                'source_branch': result.source_branch,
            }).data,
        )

    @extend_schema(
        request=CreateTaskPrInputSerializer,
        responses={200: CreateTaskPrResponseSerializer},
    )
    @action(detail=True, methods=['post'], url_path='create-pr')
    def create_pr(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        task = self.get_object()
        inp = CreateTaskPrInputSerializer(data=request.data)
        inp.is_valid(raise_exception=True)
        service = TaskPrService()
        try:
            result = service.create_pr(
                actor=_actor_from_request(request),
                task=task,
                title=inp.validated_data['title'],
                body=inp.validated_data.get('body', ''),
                base=inp.validated_data.get('base', '') or None,
                draft=inp.validated_data.get('draft', False),
            )
        except GithubNotConfigured as exc:
            raise ValidationError({
                'detail': exc.said,
                'code': 'no_github',
            }) from exc
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        except GithubNotFoundError as exc:
            return Response(
                {'detail': exc.message, 'code': 'not_found'},
                status=404,
            )
        except GithubForbiddenError as exc:
            return Response(
                {'detail': exc.message, 'code': 'forbidden'},
                status=403,
            )
        except GithubValidationError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_validation'},
                status=422,
            )
        except GithubClientError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_error'},
                status=502,
            )

        return Response(
            CreateTaskPrResponseSerializer({
                'task': result.task,
                'pull_request': asdict(result.pull_request),
            }).data,
        )

    @extend_schema(
        responses={200: TaskPullRequestSerializer},
    )
    @action(
        detail=True, methods=['get'], url_path='pr',
        pagination_class=None, filter_backends=[],
    )
    def pr(self, request: Request, pk: str | None = None) -> Response:
        """Live PR details for the task, pulled straight from GitHub.
        Returns 404 when the task isn't linked to a PR or the PR no
        longer exists on the repo."""
        task = self.get_object()
        service = TaskPrService()
        try:
            pull = service.get_pr(task)
        except GithubNotConfigured as exc:
            return Response(
                {'detail': exc.said, 'code': 'no_github'},
                status=400,
            )
        except GithubNotFoundError as exc:
            return Response(
                {'detail': exc.message, 'code': 'not_found'},
                status=404,
            )
        except GithubForbiddenError as exc:
            return Response(
                {'detail': exc.message, 'code': 'forbidden'},
                status=403,
            )
        except GithubClientError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_error'},
                status=502,
            )
        if pull is None:
            return Response(
                {'detail': 'Task is not linked to a pull request.',
                 'code': 'not_linked'},
                status=404,
            )
        return Response(TaskPullRequestSerializer(asdict(pull)).data)

    @extend_schema(request=None, responses={200: TaskSerializer, 404: None})
    @action(
        detail=True, methods=['post'], url_path='pr/refresh',
        pagination_class=None, filter_backends=[],
    )
    def refresh_pr(self, request: Request, pk: str | None = None) -> Response:
        """Ask GitHub for the pull request's real state and write it
        down, ahead of the half-hourly sweep.

        For the "done but not merged" warning: the local status is
        webhook-fed, and a missed delivery leaves the banner accusing
        somebody of not merging work they merged. This is the way to
        settle it now rather than staring at a stale warning for half
        an hour. Returns the task re-serialized, so the caller gets
        the same shape the board reads.
        """
        from apps.github.services.stale_pr_refresh import (
            StalePrRefreshService,
        )

        task = self.get_object()
        refreshed = StalePrRefreshService().refresh_for_task(task)
        if refreshed is None:
            return Response(
                {'detail': 'Task is not linked to a pull request.',
                 'code': 'not_linked'},
                status=404,
            )
        return Response(
            TaskSerializer(
                task, context=self.get_serializer_context(),
            ).data,
        )

    @extend_schema(responses={200: TaskActivityEventSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='activity')
    def activity(self, request: Request, pk: str | None = None) -> Response:
        """Audit-log rows scoped to this task, newest first. The
        realtime feed pushes new events as they happen; this endpoint
        backfills on mount."""
        return self.activity_response(self.get_object().events)
