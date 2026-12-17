"""ViewSet for the projects app."""

import logging

from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from drf_spectacular.utils import (
    OpenApiParameter,
    OpenApiResponse,
    OpenApiTypes,
    extend_schema,
    extend_schema_view,
)
from rest_framework import status as http_status
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.viewsets import ModelViewSet

from apps.ai.models import DevelopmentPlan
from apps.ai.serializers import DevelopmentPlanSerializer
from apps.github.models import GithubConnection
from apps.github.services import RepoSetupError, RepoSetupService
from apps.github.services.project_branch_files import ProjectBranchFiles
from clients.github import GithubClient, GithubClientError

from apps.projects.access import ProjectAccess
from apps.projects.project_extras import ProjectExtras
from apps.projects.models import (
    Project,
    ProjectArc,
    ProjectMembership,
    ProjectStatus,
    ProjectTemplate,
    SetupPath,
    SetupStep,
)
from apps.organizations.disciplines import DisciplineChange, Disciplines
from apps.projects.serializers import (
    AssignProjectMemberSerializer,
    CodebaseAccessStatusSerializer,
    CodebaseDirListingSerializer,
    CodebaseFileContentSerializer,
    CodebaseGraphSerializer,
    CodebaseProbeResultSerializer,
    ForkTemplateSerializer,
    JobLogSerializer,
    MemberDisciplineChangeSerializer,
    MemberDisciplineSerializer,
    MembershipSetupSerializer,
    ProjectArcSerializer,
    ProjectDashboardQueryParamsSerializer,
    ProjectDashboardSerializer,
    ProjectMemberCandidateSerializer,
    ProjectBranchSerializer,
    ProjectMembershipSerializer,
    ProjectProgressSerializer,
    ProjectSerializer,
)
from apps.projects.services import (
    CodebaseAccessService,
    CodebaseFileService,
    CodebaseReadError,
    JoinRefused,
    ProjectDashboardQuery,
    CodebaseGraphService,
    ProjectDashboardService,
    ProjectDeletionService,
    ProjectMembershipService,
    ProjectProgress,
    ProjectWorkDefaults,
)

from apps.scaffolds.services import ProjectScaffoldService, ScaffoldNotAvailable, ScaffoldRecords

from apps.github.services.task_branch_service import (
    GithubNotConfigured,
    ProjectBranchService,
)
from clients.github import (
    GithubClientError,
    GithubForbiddenError,
    GithubNotFoundError,
)

logger = logging.getLogger(__name__)


@extend_schema_view(
    list=extend_schema(
        parameters=[
            OpenApiParameter(
                name='status',
                type=str,
                enum=[s.value for s in ProjectStatus],
                description='Filter by project status.',
                required=False,
            ),
        ],
    ),
)
class ProjectViewSet(ModelViewSet):
    """CRUD for the user's projects.

    Supports `?status=active|archived` on list. Lifecycle and setup-status
    transitions happen through PATCH on the standard detail endpoint —
    no custom actions.
    """

    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated]
    http_method_names = ['get', 'post', 'patch', 'delete', 'head', 'options']

    # Members share the board and their own journey, but the project's
    # own lifecycle (rename, archive, delete) and its setup/config
    # (repo, GitHub, reset) are gated behind the `can_manage_project`
    # capability — project owner OR an org owner / admin of the org
    # this project sits in. Reads and personal / shared-work actions
    # stay open to any active member.
    _PROJECT_ADMIN_ACTIONS = frozenset({
        'update',
        'partial_update',
        'destroy',
        'complete_intro',
        'fork_template',
        'detect_installation',
    })

    def initial(self, request, *args, **kwargs):
        super().initial(request, *args, **kwargs)
        if self.action in self._PROJECT_ADMIN_ACTIONS:
            ProjectAccess.require_can_manage_project(
                request.user, self.get_object(),
            )

    def get_queryset(self):
        # Anonymous schema generation (drf-spectacular) hits this without a user
        if getattr(self, 'swagger_fake_view', False):
            return Project.objects.none()
        # All read per row by `ProjectSerializer`, and a reverse
        # one-to-one costs a query each time it is touched: one extra
        # round trip per project on the most-hit read path in the app.
        qs = (
            ProjectAccess.projects_for(self.request.user)
            .select_related('template', 'codebase_snapshot', *ScaffoldRecords.names(), *ProjectExtras.related())
            .prefetch_related('memberships', *ProjectExtras.prefetches())
        )
        status_filter = self.request.query_params.get('status')
        if status_filter in {s.value for s in ProjectStatus}:
            qs = qs.filter(status=status_filter)
        return qs

    def perform_destroy(self, instance):
        ProjectDeletionService().delete(instance)

    def perform_create(self, serializer):
        # Lazy imports — the projects app shouldn't take hard deps on
        # billing or ai at module-import time (migration ordering +
        # circular-import safety).
        from apps.ai.services.default_channels import seed_default_channels
        from apps.organizations.services import DefaultOrganizationService

        # Default to the caller's own workspace when they didn't pick one;
        # a user who hasn't set one up is sent to do that first.
        organization = serializer.validated_data.get('organization')
        if organization is None:
            organization = DefaultOrganizationService.require_for(
                self.request.user,
            )

        project = serializer.save(
            user=self.request.user, organization=organization,
        )
        seed_default_channels(project=project, user=self.request.user)
        self._request_scaffold(project, serializer.validated_data)
        ProjectWorkDefaults.apply(project, serializer.validated_data)
        ProjectMembershipService.open_to_team(project)

    @staticmethod
    def _request_scaffold(project, data) -> None:
        """Record that they want starter code written, if they asked.

        After the project exists, because there is nothing to attach
        the request to before that, and outside the quota block
        because a scaffold costs no quota of its own — it writes into
        a repository the project already counts for.

        A refusal is logged rather than raised: the project is made
        and theirs, and failing the create over the shape of a
        scaffold would lose the whole thing over the smaller half.
        """
        project_type = (data.get('scaffold_project_type') or '').strip()
        if not project_type:
            return
        try:
            ProjectScaffoldService().request(
                project=project,
                project_type=project_type,
                backend_framework=(
                    data.get('scaffold_backend_framework') or ''
                ).strip(),
                frontend_framework=(
                    data.get('scaffold_frontend_framework') or ''
                ).strip(),
            )
        except ScaffoldNotAvailable as exc:
            logger.warning(
                'projects: could not queue a scaffold for %s — %s',
                project.pk, exc,
            )

    @extend_schema(
        methods=['GET'],
        responses={200: ProjectMembershipSerializer(many=True)},
    )
    @extend_schema(
        methods=['POST'],
        request=AssignProjectMemberSerializer,
        responses={201: ProjectMembershipSerializer},
    )
    @action(
        detail=True,
        methods=['get', 'post'],
        url_path='members',
        url_name='members',
        pagination_class=None,
        filter_backends=[],
    )
    def members(self, request: Request, pk: str | None = None) -> Response:
        """GET: active roster, visible to any member. POST: assign an
        enrolled org member — the project owner's counterpart to the
        org-admin assignment surface."""
        project = self.get_object()
        if request.method == 'POST':
            return self._assign_member(request, project)
        memberships = (
            ProjectMembership.objects.active()
            .filter(project=project)
            .select_related('user', 'project')
            .order_by('created_at')
        )
        return Response(
            ProjectMembershipSerializer(memberships, many=True).data,
        )

    @extend_schema(responses={200: MemberDisciplineSerializer(many=True)})
    @action(
        detail=True,
        methods=['get'],
        url_path='disciplines',
        url_name='disciplines',
        pagination_class=None,
        filter_backends=[],
    )
    def disciplines(self, request: Request, pk=None) -> Response:
        """The disciplines a member of this project may pick, as its workspace offers them, in order."""
        project = self.get_object()
        return Response(MemberDisciplineSerializer(Disciplines.of_workspace(project.organization_id).offered(), many=True).data)

    @extend_schema(methods=['DELETE'], responses={204: None})
    @extend_schema(methods=['PATCH'], request=MemberDisciplineChangeSerializer, responses={200: ProjectMembershipSerializer})
    @action(
        detail=True,
        methods=['patch', 'delete'],
        url_path=r'members/(?P<membership_id>[0-9a-f-]{36})',
        url_name='member-detail',
    )
    def remove_member(
        self,
        request: Request,
        pk: str | None = None,
        membership_id: str | None = None,
    ) -> Response:
        """PATCH: the owner gives a member another discipline. DELETE: the owner removes a member from their project.
        Soft delete — the row reactivates on re-assignment."""
        from apps.projects.views.membership_actions import MembershipHttp

        project = self.get_object()
        self._require_can_manage_members(request, project)
        membership = get_object_or_404(
            ProjectMembership.objects.select_related('user', 'project'), pk=membership_id, project=project,
        )
        if request.method == 'PATCH':
            return MembershipHttp.change_discipline_response(membership, request.data)
        return MembershipHttp.remove_response(membership)

    @extend_schema(
        responses={200: ProjectMemberCandidateSerializer(many=True)},
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='members/candidates',
        url_name='member-candidates',
        pagination_class=None,
        filter_backends=[],
    )
    def member_candidates(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Enrolled members of the project's org who aren't on the
        roster yet, for whoever may manage its people. Not for a plain
        member, so they can't enumerate the org."""
        from apps.organizations.enums import EnrollmentStatus
        from apps.organizations.models import Enrollment

        project = self.get_object()
        self._require_can_manage_members(request, project)
        on_roster = ProjectMembership.objects.active().filter(
            project=project,
        ).values_list('user_id', flat=True)
        candidates = (
            Enrollment.objects
            .filter(
                organization=project.organization,
                status=EnrollmentStatus.ACTIVE,
                user__isnull=False,
            )
            .exclude(user_id__in=on_roster)
            .select_related('user')
            .order_by('user__first_name', 'user__email')
        )
        return Response(
            ProjectMemberCandidateSerializer(candidates, many=True).data,
        )

    def _assign_member(self, request: Request, project) -> Response:
        from apps.projects.views.membership_actions import MembershipHttp

        self._require_can_manage_members(request, project)
        return MembershipHttp.assign_response(
            project=project, data=request.data,
        )

    @staticmethod
    def _require_can_manage_members(request: Request, project) -> None:
        ProjectAccess.require_can_manage_project_members(request.user, project)

    @extend_schema(
        request=MembershipSetupSerializer,
        responses={200: ProjectSerializer},
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='membership/setup',
        url_name='membership-setup',
    )
    def membership_setup(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Assigned member picks their own archetype + focus during the
        join ceremony. Writes to the caller's membership row — the
        project-level fields are untouched.

        Both answers default to the account's own training identity,
        the same resolution project creation uses, so somebody who has
        answered once is not asked again on their first join. When the
        account is blank, what they answer here becomes the account's
        identity — this is the other place the question gets asked, so
        it is the other place worth remembering it.
        """
        from rest_framework.exceptions import NotFound

        from apps.projects.services import ProjectIdentityService

        project = self.get_object()
        body = MembershipSetupSerializer(data=request.data, context={'organization_id': project.organization_id})
        body.is_valid(raise_exception=True)
        discipline = Disciplines.of_workspace(project.organization_id).get(body.validated_data.pop('discipline', ''))
        identity = ProjectIdentityService()
        answers = identity.for_join(body.validated_data, user=request.user, project=project)
        # The row can vanish between get_object() and here if the owner
        # removes the member mid-ceremony — surface a clean 404, not a
        # 500.
        membership = ProjectMembership.objects.active().filter(
            project=project, user=request.user,
        ).first()
        if membership is None:
            raise NotFound('You are no longer a member of this project.')
        try:
            # A team's member meets no EM: their answers are the whole of
            # joining, saved with it or not at all.
            with transaction.atomic():
                membership.archetype = body.validated_data['archetype']
                membership.specialization = body.validated_data['specialization']
                DisciplineChange.apply(membership, discipline)
                membership.save(update_fields=['archetype', *DisciplineChange.FIELDS, 'updated_at'])
                identity.remember_for(request.user, answers)
                if identity.is_team(project.organization):
                    ProjectMembershipService.join_directly(project=project, user=request.user)
        except JoinRefused as exc:
            return Response({'detail': exc.said}, status=http_status.HTTP_400_BAD_REQUEST)
        project = self.get_queryset().get(pk=project.pk)
        return Response(
            ProjectSerializer(project, context={'request': request}).data,
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'kind',
                str,
                description='Which job — `scaffold`, and whatever comes next.',
            ),
        ],
        responses={200: JobLogSerializer},
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='job-log',
        url_name='job-log',
    )
    def job_log(self, request: Request, pk: str | None = None) -> Response:
        """What a long job on this project is printing.

        Read once, when a tab opens or comes back. After that the lines
        arrive over the socket — the realtime layer has no replay, so
        this is what a reader who joined mid-run or missed an event
        sees instead of an empty box.
        """
        from apps.projects.services import JobLog

        snapshot = JobLog(
            project_id=self.get_object().pk,
            kind=request.query_params.get('kind', ''),
        ).snapshot()
        return Response(JobLogSerializer(snapshot).data)

    @extend_schema(request=None, responses={200: ProjectSerializer})
    @action(
        detail=True,
        methods=['post'],
        url_path='intro/complete',
        url_name='intro-complete',
    )
    def complete_intro(self, request: Request, pk: str | None = None) -> Response:
        """Mark the one-time intro walkthrough complete for this
        project. Idempotent — re-posting after completion is a no-op.
        """
        project = self.get_object()
        if project.intro_completed_at is None:
            project.intro_completed_at = timezone.now()
            project.save(update_fields=['intro_completed_at', 'updated_at'])
        return Response(ProjectSerializer(project, context={'request': request}).data)

    @extend_schema(
        request=ForkTemplateSerializer,
        responses={200: ProjectSerializer},
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='fork-template',
        url_name='fork-template',
    )
    def fork_template(self, request: Request, pk: str | None = None) -> Response:
        project = self.get_object()
        body = ForkTemplateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        template = get_object_or_404(
            ProjectTemplate, pk=body.validated_data['template_id'],
        )
        connection = (
            GithubConnection.objects
            .filter(user=request.user)
            .exclude(access_token='')
            .first()
        )
        if connection is None:
            return Response(
                {'detail': 'Connect your GitHub account before forking.'},
                status=http_status.HTTP_409_CONFLICT,
            )

        service = RepoSetupService(
            project, GithubClient(_fresh_github_token(connection)),
        )
        try:
            forked_full_name = service.fork_template(template)
        except RepoSetupError:
            logger.warning('template fork failed', exc_info=True)
            return Response(
                {'detail': RepoSetupError.DETAIL},
                status=http_status.HTTP_400_BAD_REQUEST,
            )

        project.repo_full_name = forked_full_name
        project.setup_path = SetupPath.NEW
        # A fork settles the repo, so it lands where any other
        # repo-settled project lands. Said once in `SetupStep` rather
        # than spelled out here: this line and the serializer's answer
        # to the same question drifted apart the last time one of them
        # moved. A brand-new fork is the case that most needs the
        # install and sandbox panels — nothing is wired to it yet.
        project.setup_step = SetupStep.repo_settled_step()
        project.template = template
        project.save(
            update_fields=[
                'repo_full_name', 'setup_path', 'setup_step',
                'template', 'updated_at',
            ],
        )
        return Response(ProjectSerializer(project, context={'request': request}).data)

    @extend_schema(request=None, responses={200: ProjectSerializer})
    @action(
        detail=True,
        methods=['post'],
        url_path='detect-installation',
        url_name='detect-installation',
    )
    def detect_installation(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Check whether the reviewer App is already installed on the
        repo's owner account. Sets `github_installation_id` if found.
        Lets apprentices skip the manual install flow when they (or
        their org) installed Lars previously.
        """
        project = self.get_object()
        if not project.repo_full_name:
            return Response(ProjectSerializer(project, context={'request': request}).data)
        connection = (
            GithubConnection.objects
            .filter(user=request.user)
            .exclude(access_token='')
            .first()
        )
        if connection is None:
            return Response(
                {'detail': 'Connect your GitHub account before detecting.'},
                status=http_status.HTTP_409_CONFLICT,
            )

        service = RepoSetupService(
            project, GithubClient(_fresh_github_token(connection)),
        )
        installation_id = service.discover_installation()
        if (
            installation_id is not None
            and project.github_installation_id != installation_id
        ):
            project.github_installation_id = installation_id
            project.save(
                update_fields=['github_installation_id', 'updated_at'],
            )
        return Response(ProjectSerializer(project, context={'request': request}).data)

    @extend_schema(
        responses={200: ProjectBranchSerializer(many=True)},
        parameters=[],
        filters=False,
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='branches',
        url_name='branches',
        pagination_class=None,
        filter_backends=[],
    )
    def branches(self, request: Request, pk: str | None = None) -> Response:
        """List branches on the project's GitHub repo, default first."""
        project = self.get_object()
        try:
            results = ProjectBranchService().list_branches(project)
        except GithubNotConfigured as exc:
            return Response(
                {'detail': exc.said, 'code': 'no_github'}, status=400,
            )
        except GithubNotFoundError as exc:
            return Response(
                {'detail': exc.message, 'code': 'not_found'}, status=404,
            )
        except GithubForbiddenError as exc:
            return Response(
                {'detail': exc.message, 'code': 'forbidden'}, status=403,
            )
        except GithubClientError as exc:
            return Response(
                {'detail': exc.message, 'code': 'github_error'},
                status=502,
            )
        return Response(
            ProjectBranchSerializer(
                [
                    {
                        'name': b.name,
                        'commit_sha': b.commit_sha,
                        'is_default': b.is_default,
                        'is_protected': b.is_protected,
                    }
                    for b in results
                ],
                many=True,
            ).data,
        )

    @extend_schema(
        responses={
            200: DevelopmentPlanSerializer,
            204: None,
        },
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='plan',
        url_name='plan',
    )
    def plan(self, request: Request, pk: str | None = None) -> Response:
        """Latest development plan for this project, or 204 if there
        isn't one yet (no interview has been finalized).

        Used by the Settings → EM panel to render the plan card without
        having to know the plan id up-front. Ordered by created_at desc
        — accepted plans come before drafts, and pre-revision rows
        (superseded) only surface when there's no newer version. The
        FE renders the right state for each status.
        """
        project = self.get_object()
        plan = (
            DevelopmentPlan.objects
            .filter(project=project, user=request.user)
            .select_related('interview')
            .order_by('-created_at')
            .first()
        )
        if plan is None:
            return Response(status=http_status.HTTP_204_NO_CONTENT)
        return Response(DevelopmentPlanSerializer(plan).data)

    @extend_schema(responses=ProjectArcSerializer)
    @action(
        detail=True,
        methods=['get'],
        url_path='arc',
        url_name='arc',
    )
    def arc(self, request: Request, pk: str | None = None) -> Response:
        """The caller's own arc (the EM's long-view narrative of
        their apprenticeship) on this project, or 204 if they have none
        yet. The arc is per-member; this returns the requesting user's
        highest version, never another member's."""
        project = self.get_object()
        latest = (
            ProjectArc.objects
            .filter(project=project, user=request.user)
            .order_by('-version')
            .first()
        )
        if latest is None:
            return Response(status=http_status.HTTP_204_NO_CONTENT)
        return Response(ProjectArcSerializer(latest).data)

    @extend_schema(responses={200: ProjectProgressSerializer})
    @action(
        detail=True,
        methods=['get'],
        url_path='progress',
        url_name='progress',
    )
    def progress(self, request: Request, pk: str | None = None) -> Response:
        """Counts and dates for Home."""
        project = self.get_object()
        return Response(
            ProjectProgressSerializer(
                ProjectProgress(project, request.user).read(),
            ).data,
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                'date_from', OpenApiTypes.DATE,
                description='Inclusive start of the window. Defaults to 29 days before date_to.',
            ),
            OpenApiParameter(
                'date_to', OpenApiTypes.DATE,
                description='Inclusive end of the window. Defaults to today.',
            ),
        ],
        responses={
            200: ProjectDashboardSerializer,
            400: OpenApiResponse(description='Invalid date range.'),
        },
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='dashboard',
        url_name='dashboard',
        pagination_class=None,
        filter_backends=[],
    )
    def dashboard(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """What the project did over a window: delivery, code and flow
        figures with the series behind the home page's charts."""
        from dataclasses import asdict

        project = self.get_object()
        params = ProjectDashboardQueryParamsSerializer(data=request.query_params)
        params.is_valid(raise_exception=True)
        result = ProjectDashboardService().build(
            query=ProjectDashboardQuery(project=project, **params.validated_data),
        )
        return Response(ProjectDashboardSerializer(asdict(result)).data)

    @extend_schema(responses={200: CodebaseAccessStatusSerializer})
    @action(
        detail=True,
        methods=['get'],
        url_path='codebase-access',
        url_name='codebase-access',
    )
    def codebase_access(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Status of agent codebase access for this project — the four
        gates (GitHub OAuth, repo linked, App installed, study
        snapshot ready) the chat tools depend on."""
        from dataclasses import asdict

        project = self.get_object()
        result = CodebaseAccessService().status(
            project=project, user=request.user,
        )
        return Response(CodebaseAccessStatusSerializer(asdict(result)).data)

    @extend_schema(
        request=None, responses={202: CodebaseAccessStatusSerializer},
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='codebase-access/rebuild',
        url_name='codebase-access-rebuild',
    )
    def codebase_access_rebuild(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Flip the snapshot to PENDING and enqueue a fresh study
        run. FE polls the status endpoint to learn when it lands."""
        from dataclasses import asdict

        project = self.get_object()
        service = CodebaseAccessService()
        service.queue_rebuild(project=project, triggered_by=request.user)
        result = service.status(project=project, user=request.user)
        return Response(
            CodebaseAccessStatusSerializer(asdict(result)).data,
            status=http_status.HTTP_202_ACCEPTED,
        )

    @extend_schema(
        request=None,
        responses={
            200: CodebaseAccessStatusSerializer,
            409: None,
        },
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='codebase-access/cancel-rebuild',
        url_name='codebase-access-cancel-rebuild',
    )
    def codebase_access_cancel_rebuild(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Cancel a stuck / in-flight sandbox build. Revokes the
        underlying Celery task (best-effort) and flips the snapshot
        to FAILED so the "Rebuilding…" banner unsticks. 409 when
        there's no study in flight to cancel."""
        from dataclasses import asdict

        project = self.get_object()
        service = CodebaseAccessService()
        cancelled = service.cancel_rebuild(project=project)
        if not cancelled:
            return Response(
                {'detail': 'No sandbox build is currently running.'},
                status=http_status.HTTP_409_CONFLICT,
            )
        # Refresh so the response carries the FAILED state, not the
        # cached PENDING one from before the update.
        project.refresh_from_db()
        result = service.status(project=project, user=request.user)
        return Response(CodebaseAccessStatusSerializer(asdict(result)).data)

    @extend_schema(
        request=None, responses={200: CodebaseAccessStatusSerializer},
    )
    @action(
        detail=True,
        methods=['delete'],
        url_path='codebase-access/remove',
        url_name='codebase-access-remove',
    )
    def codebase_access_remove(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Remove the checkout from our server entirely — deletes the
        on-disk clone and its row. The project reads as never-built
        afterwards; a rebuild re-clones from scratch. Non-destructive
        to the GitHub repo."""
        from dataclasses import asdict

        project = self.get_object()
        service = CodebaseAccessService()
        service.remove_codebase(project=project, triggered_by=request.user)
        project.refresh_from_db()
        result = service.status(project=project, user=request.user)
        return Response(CodebaseAccessStatusSerializer(asdict(result)).data)

    @extend_schema(
        request=None, responses={200: CodebaseProbeResultSerializer},
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='codebase-access/probe',
        url_name='codebase-access-probe',
    )
    def codebase_access_probe(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """Fire the real list_dir tool against the project root. Same
        path the chat agent walks; a green response is a real
        end-to-end "yes the agent can read this repo"."""
        from dataclasses import asdict

        project = self.get_object()
        result = CodebaseAccessService().probe(
            project=project, user=request.user,
        )
        return Response(CodebaseProbeResultSerializer(asdict(result)).data)

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='path',
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
                description=(
                    'Folder to list, relative to the repository root. '
                    'Omitted or empty lists the root.'
                ),
            ),
            OpenApiParameter(
                name='branch',
                type=str,
                location=OpenApiParameter.QUERY,
                required=False,
                description='A branch to read it on, from GitHub. Omitted reads the clone, which follows the default branch.',
            ),
        ],
        responses={200: CodebaseDirListingSerializer, 400: None},
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='codebase/entries',
        url_name='codebase-entries',
    )
    def codebase_entries(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """One folder of the repository, read off the checkout, or off GitHub on the branch asked for.

        Not recursive: the page asks for a folder when somebody opens
        it, so a request costs what they just clicked rather than what
        the repository weighs.
        """
        path = request.query_params.get('path', '')
        branch = request.query_params.get('branch', '').strip()
        return self._codebase_read(
            request,
            read=lambda project: (
                ProjectBranchFiles().list_dir(project, branch, path)
                if branch
                else CodebaseFileService().list_dir(project=project, user=request.user, path=path)
            ),
            serializer=CodebaseDirListingSerializer,
        )

    @extend_schema(
        parameters=[
            OpenApiParameter(
                name='path',
                type=str,
                location=OpenApiParameter.QUERY,
                required=True,
                description='File to read, relative to the repository root.',
            ),
        ],
        responses={200: CodebaseFileContentSerializer, 400: None},
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='codebase/file',
        url_name='codebase-file',
    )
    def codebase_file(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """One file of the repository, whole or not at all."""
        return self._codebase_read(
            request,
            read=lambda project: CodebaseFileService().read_file(
                project=project,
                user=request.user,
                path=request.query_params.get('path', ''),
            ),
            serializer=CodebaseFileContentSerializer,
        )

    @extend_schema(
        responses={200: CodebaseGraphSerializer, 400: None},
        description=(
            'The repository as a graph: source files as nodes, imports '
            'between them as edges. Answers `status=building` and queues '
            'the walk the first time it is asked.'
        ),
    )
    @action(
        detail=True,
        methods=['get'],
        url_path='codebase/graph',
        url_name='codebase-graph',
    )
    def codebase_graph(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        """The import graph, or the news that one is being built.

        Read off what the codebase worker wrote, never built here: the
        web container mounts the workspace read-only, and a walk over a
        checkout on a network volume is not something a browser should
        be holding a connection open for.
        """
        return self._codebase_read(
            request,
            read=lambda project: CodebaseGraphService().get(
                project=project, user=request.user,
            ),
            serializer=CodebaseGraphSerializer,
            shape=self._graph_payload,
        )

    @extend_schema(
        request=None,
        responses={202: CodebaseGraphSerializer, 400: None},
        description='Build the graph again, for a repository that moved on.',
    )
    @action(
        detail=True,
        methods=['post'],
        url_path='codebase/graph/rebuild',
        url_name='codebase-graph-rebuild',
    )
    def codebase_graph_rebuild(
        self, request: Request, pk: str | None = None,
    ) -> Response:
        return self._codebase_read(
            request,
            read=lambda project: CodebaseGraphService().rebuild(
                project=project, user=request.user,
            ),
            serializer=CodebaseGraphSerializer,
            shape=self._graph_payload,
            status_code=http_status.HTTP_202_ACCEPTED,
        )

    @staticmethod
    def _graph_payload(result) -> dict:
        """One flat object whether or not there is a graph yet.

        A `building` answer carries empty collections rather than nulls
        so the client renders one shape and branches on `status`, not
        on whether a key happens to be there.
        """
        graph = result.graph
        return {
            'status': result.status,
            'nodes': [
                {
                    'path': node.path,
                    'group': node.group,
                    'language': node.language,
                    'imported_by': node.imported_by,
                    'imports': node.imports,
                }
                for node in (graph.nodes if graph else [])
            ],
            'edges': [
                {'source': edge.source, 'target': edge.target}
                for edge in (graph.edges if graph else [])
            ],
            'files_scanned': graph.files_scanned if graph else 0,
            'truncated': graph.truncated if graph else False,
            'unresolved': graph.unresolved if graph else 0,
            'built_at': graph.built_at if graph else '',
            'revision': graph.revision if graph else '',
        }

    def _codebase_read(
        self,
        request: Request,
        *,
        read,
        serializer,
        shape=None,
        status_code: int = http_status.HTTP_200_OK,
    ) -> Response:
        """Every codebase read answers the same way when it cannot.

        400 with a `reason` rather than a bare message, because the
        page branches on it: a repository nobody has connected offers
        a different next step from a file that turns out to be a PNG,
        and a checkout that is still being cloned wants neither.

        `shape` is for results that are not one flat dataclass. The
        graph carries a status beside a nested object, and `asdict` of
        that would hand the client `graph: null` to branch on as well
        as the status, which is two ways to ask one question.
        """
        from dataclasses import asdict

        project = self.get_object()
        try:
            result = read(project)
        except CodebaseReadError as exc:
            return Response(exc.payload, status=http_status.HTTP_400_BAD_REQUEST)
        payload = shape(result) if shape else asdict(result)
        return Response(serializer(payload).data, status=status_code)


def _fresh_github_token(connection) -> str:
    """The connection's access token, renewed first if it has aged out.
    App user tokens last eight hours, so reading the column raw hands
    callers a dead token from a grant that is perfectly healthy."""
    from apps.github.services import GithubConnectionTokenService

    return GithubConnectionTokenService().fresh_token(connection)
