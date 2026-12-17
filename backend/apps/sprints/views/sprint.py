"""`SprintViewSet` — read-only HTTP surface for sprints.

Sprint mutations (create, start, complete, archive, reopen, update,
membership, carry-over, task creation) are agent-only and go through
`apps.teammates.agents.__shared__.sprint_tools.*`, which call `SprintService`
directly. The apprentice's HTTP role is to *see* their sprints, not
to drive their lifecycle.

`get_queryset` enforces the auth rule: callers see sprints on projects
they own. The list path annotates per-status task counts so the
serializer renders them without N+1.
"""

from __future__ import annotations

from drf_spectacular.utils import (
    OpenApiParameter,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status as http_status
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.mixins import (
    DestroyModelMixin,
    ListModelMixin,
    RetrieveModelMixin,
)
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import GenericViewSet

from apps.ai.utils.agent_actor import planner_actor
from apps.projects.access import ProjectAccess

from apps.projects.project_extras import ProjectExtras
from apps.sprints.views.mixins import ActivityFeedMixin
from apps.sprints.views.sprint_backlog import SprintBacklogMixin
from apps.sprints.filters import SprintFilter
from apps.sprints.models import CLOSED_STATUSES, Sprint, SprintStatus
from apps.sprints.models.task import TaskStatus
from apps.sprints.serializers import (
    SprintCountsSerializer,
    SprintSerializer,
    TaskActivityEventSerializer,
    TeamMemberPulseSerializer,
)
from apps.sprints.services import (
    ActorContext,
    SprintService,
    SprintTransitionError,
    TeamPulseService,
)


def _actor_from_request(request: Request) -> ActorContext:
    """ActorContext for HTTP-direct mutations. Sprint mutations are
    locked to agents now; this helper remains here for the task views
    that still allow user-driven writes."""
    return ActorContext(user=request.user)


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Scope the list to a single project.',
                required=False,
            ),
            OpenApiParameter(
                'status', str, OpenApiParameter.QUERY,
                description='Filter by sprint status (planned / active / completed / archived).',
                required=False,
            ),
        ],
    ),
    destroy=extend_schema(
        responses={204: None, 400: None, 404: None},
        description=(
            'Hard delete a sprint. Allowed from `planned` and `archived` '
            'only; `active` and `completed` must be archived first so '
            'their audit trail survives the cleanup. Cascades to tasks, '
            'comments, members, events, kickoff/retro calls.'
        ),
    ),
)
class SprintViewSet(
    ActivityFeedMixin,
    SprintBacklogMixin,
    DestroyModelMixin,
    RetrieveModelMixin,
    ListModelMixin,
    GenericViewSet,
):
    serializer_class = SprintSerializer
    permission_classes = [IsAuthenticated]
    filterset_class = SprintFilter

    # Actions that resolve a sprint only to reach a related manager off
    # it and never serialise the sprint itself. The per-status counts
    # and the member prefetch below exist for `SprintSerializer`; on
    # these they buy a tasks LEFT JOIN with eight filtered aggregates
    # plus two prefetch queries, for responses that contain neither.
    #
    # `team_pulse` belongs here despite reading `sprint.members`:
    # `TeamPulseService.get_pulse` calls `sprint.members
    # .select_related('user')`, and `select_related` on a related
    # manager clones the queryset and drops
    # `_prefetched_objects_cache` — so it issues its own query anyway
    # and the prefetch was executed and thrown away.
    _LEAN_ACTIONS = frozenset({'activity', 'team_pulse'})

    #: Sprints that have not happened yet read forwards; everything
    #: else reads backwards. A list of planned sprints answers "what
    #: is next", so the one starting soonest belongs at the top, while
    #: a list of finished ones answers "what just happened".
    #:
    #: It only started mattering with road maps. A project used to
    #: have one planned sprint at a time, so newest-first and
    #: soonest-first were the same list; a road map puts eight down at
    #: once and newest-first opens on the one three months away.
    _FORWARD_STATUSES = frozenset({SprintStatus.PLANNED})

    def _ordering(self) -> tuple[str, ...]:
        asked = self.request.query_params.get('status', '')
        if asked in self._FORWARD_STATUSES:
            return ('start_date', 'number')
        return ('-start_date', '-number')

    def get_queryset(self):
        if getattr(self, 'swagger_fake_view', False):
            return Sprint.objects.none()
        action = getattr(self, 'action', None)
        # The backlog is read by its id, and nothing else here: it is never listed, started or changed like a sprint.
        manager = Sprint.with_backlog if action in ('retrieve', 'activity') else Sprint.objects
        base = manager.filter(ProjectAccess.member_q(self.request.user))
        # Drafts belong to the studio, which lists its own.
        if action == 'list':
            base = base.committed()
        if action in self._LEAN_ACTIONS:
            return base
        return (
            base
            .select_related('project', *ProjectExtras.related('project'), 'kickoff_call')
            .prefetch_related('members', 'members__user')
            .with_task_stats()
            .order_by(*self._ordering())
        )

    @staticmethod
    def _require_project_owner(request: Request, sprint: Sprint) -> None:
        """Destructive lifecycle actions stay behind the
        `can_manage_project` gate — the project owner OR an org
        owner / admin of the project's org. Members share the board
        but don't get to erase or retire it."""
        ProjectAccess.require_can_manage_project(
            request.user, sprint.project,
            message=(
                'Only the project owner or an org owner / admin '
                'can archive or delete sprints.'
            ),
        )

    @extend_schema(
        responses={200: SprintCountsSerializer},
        parameters=[
            OpenApiParameter(
                'project_id', str, OpenApiParameter.QUERY,
                description='Scope counts to a single project.',
                required=True,
            ),
        ],
    )
    @action(detail=False, methods=['get'], url_path='counts')
    def counts(self, request: Request) -> Response:
        """Per-status tallies used by the sprints menu badges."""
        project_id = request.query_params.get('project_id')
        if not project_id:
            raise ValidationError({'project_id': 'Required.'})
        qs = Sprint.objects.filter(
            ProjectAccess.member_q(request.user), project_id=project_id,
        )
        return Response({
            'planned': qs.filter(status=SprintStatus.PLANNED).count(),
            'active': qs.filter(status=SprintStatus.ACTIVE).count(),
            'completed': qs.filter(status=SprintStatus.COMPLETED).count(),
            'archived': qs.filter(status=SprintStatus.ARCHIVED).count(),
        })

    @extend_schema(
        request=None,
        responses={200: SprintSerializer, 409: None},
    )
    @action(detail=True, methods=['post'], url_path='start-when-ready')
    def start_when_ready(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Apprentice-driven sprint start. Flips `planned → active`,
        attributed to the EM as the deputy actor (mirrors
        `complete_when_ready`).

        Refused with 400 when the sprint isn't in `planned`, and with
        409 when another sprint on the project is already in flight —
        the apprentice has to finish or carry over the active one
        first."""
        sprint = self.get_object()
        if sprint.status != SprintStatus.PLANNED:
            raise ValidationError(
                {'detail': f'Sprint is not planned (status={sprint.status}).'},
            )
        actor = planner_actor(request.user)
        try:
            updated = SprintService().start_sprint(
                actor=actor, sprint=sprint,
            )
        except SprintTransitionError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(SprintSerializer(updated).data)

    @extend_schema(
        request=None,
        responses={200: SprintSerializer},
    )
    @action(detail=True, methods=['post'], url_path='complete-when-ready')
    def complete_when_ready(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Apprentice-driven sprint completion gated on "no open
        tasks". Mirrors the auto-start clock pattern: the work is the
        decision, the apprentice confirms, the EM is the attributed
        deputy. Rejects with 400 when anything is still open so the
        agent-only carry-over path remains the way to wrap a
        partially-done sprint."""
        sprint = self.get_object()
        if sprint.status != SprintStatus.ACTIVE:
            raise ValidationError({'detail': 'Sprint is not active.'})
        open_count = sprint.tasks.exclude(status__in=CLOSED_STATUSES).count()
        if open_count:
            raise ValidationError({
                'detail': (
                    f'{open_count} task(s) still open. Ask the EM to '
                    'carry them over or close them first.'
                ),
            })
        actor = planner_actor(request.user)
        try:
            updated, _open_tasks = SprintService().complete_sprint(
                actor=actor, sprint=sprint,
            )
        except SprintTransitionError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(SprintSerializer(updated).data)

    def destroy(self, request: Request, *args, **kwargs) -> Response:
        """Apprentice-driven hard delete. Refuses with 400 when the
        sprint isn't in a deletable state — `active` and `completed`
        must be archived first so their audit trail survives.

        Implemented on `DestroyModelMixin` rather than as a custom
        `@action` so the HTTP verb (DELETE) matches the semantics and
        the FE codegen produces the idiomatic `sprintsDestroy` hook.
        """
        sprint = self.get_object()
        self._require_project_owner(request, sprint)
        actor = planner_actor(request.user)
        try:
            SprintService().delete_sprint(actor=actor, sprint=sprint)
        except SprintTransitionError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(status=http_status.HTTP_204_NO_CONTENT)

    @extend_schema(request=None, responses={200: SprintSerializer})
    @action(detail=True, methods=['post'], url_path='archive')
    def archive(self, request: Request, pk: str | None = None) -> Response:
        """Apprentice-driven archive. Accepts the sprint from any
        status (planned / active / completed / archived) — the service
        stamps `archived_at`, records a SPRINT_ARCHIVED event, and
        is reversible from the archived state via the agent-side
        reopen tool. Idempotent when the sprint is already archived.

        Attributed to the EM as the deputy actor, same as
        `start-when-ready` and `complete-when-ready`."""
        sprint = self.get_object()
        self._require_project_owner(request, sprint)
        actor = planner_actor(request.user)
        updated = SprintService().archive_sprint(
            actor=actor, sprint=sprint,
        )
        return Response(SprintSerializer(updated).data)

    @extend_schema(
        responses={200: TeamMemberPulseSerializer(many=True)},
        parameters=[],
        filters=False,
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='team-pulse',
        pagination_class=None,
        filter_backends=[],
    )
    def team_pulse(self, request: Request, pk: str | None = None) -> Response:
        """Live "what each member is doing right now" rows for the
        sprint detail panel — derived from sprint membership + each
        assignee's in-progress tasks. No new presence model."""
        sprint = self.get_object()
        pulses = TeamPulseService.get_pulse(sprint)
        return Response(
            TeamMemberPulseSerializer(pulses, many=True).data,
        )

    @extend_schema(responses={200: TaskActivityEventSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='activity')
    def activity(self, request: Request, pk: str | None = None) -> Response:
        """Audit-log rows for the whole sprint, newest first.

        The per-task feed (`/tasks/{id}/activity`) already existed, but
        the sprint dashboard wants one stream across every task plus the
        sprint-level lifecycle rows. `SprintEvent.sprint` is the FK that
        makes that a filter rather than a new model — task rows carry a
        `task`, lifecycle rows leave it null, and both belong here.

        `select_related` on the task keeps the code/title render off an
        N+1, mirroring the actor hydration the serializer already does.
        """
        return self.activity_response(self.get_object().events)
