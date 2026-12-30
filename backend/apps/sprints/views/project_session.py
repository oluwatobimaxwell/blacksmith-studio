"""A person's chats with a teammate on a project, not tied to a ticket: DevOps in Deployments, code in the studio.

`GET    /project-sessions/?project=<id>&kind=<kind>`       their chats of the kind, the latest active first
`GET    /project-sessions/current/?project=<id>&kind=…`    the chat they were last in, or a first one
`POST   /project-sessions/`  {project, kind}               a new, empty chat
`POST   /project-sessions/<id>/apps/` {app}             a Studio app the chat works on too
`DELETE /project-sessions/<id>/apps/<app id>/`           one it no longer works on
`POST   /project-sessions/task/` {project, kind, task}    a ticket dropped on the chats: owned, a teammate on it, worked in a new chat
`POST   /project-sessions/<id>/teammate/` {agent_slug}     give a code chat to another teammate
`GET    /project-sessions/<id>/`                           one chat
`DELETE /project-sessions/<id>/`                           out of the history, its session ended
`GET    /project-sessions/<id>/runs/`                      its turns, oldest first
`GET    /project-sessions/<id>/messages/`                  what they said, oldest first
`GET    /project-sessions/<id>/history/?turns=&upto=`      its newest turns and what was said among them, a page at a time
`POST   /project-sessions/<id>/messages/`                  say something: read by the running turn, or starts one
`POST   /project-sessions/artifact/` {document, body}       ask from inside an artifact, in a chat nobody sees
`POST   /project-sessions/<id>/interrupt/`                 stop the reply; the session stays open
`POST   /project-sessions/<id>/stop/`                      end the session
`POST   /project-sessions/<id>/retry/`                     ask again now for a machine
`GET    /project-sessions/<id>/sandboxes/`                 its sandboxes and their last readings
`POST   /project-sessions/<id>/sandbox/rebuild/`           swap its sandbox for a fresh one
`GET    /project-sessions/<id>/usage/`                     what its turns used
`GET    /project-sessions/<id>/branch/entries|file|search/`   its branch as files, as a ticket's
`POST   /project-sessions/<id>/branch/file/save/`         a file edited in the studio, into its machine
`GET    /project-sessions/<id>/pr/files/?push=|machine=`   its change, file by file, as a ticket's
`GET    /project-sessions/<id>/pushes/`, `…/undo/`          its turns' pushes, and undoing one
`GET    /project-sessions/<id>/branch/sync/`, `POST`       its machine against GitHub, and bringing them in step
`GET    /project-sessions/<id>/file-change/?path=`         one changed file, from its machine
`GET    /project-sessions/<id>/pr/status/`, `reviews/`, `pr/merge|fix-conflicts/`   its pull request
`GET    /project-sessions/<id>/qa/`, `qa/cases/…`          its test cases
`GET    /project-sessions/<id>/design-review/`, `…/verdict|notes/…`   its design review
`GET    /project-sessions/<id>/runs/<run_id>/output|file/<ref>/`   a step's detail
`GET    /project-sessions/<id>/server-commands/`, `…/<command_id>/allow|decline/`   commands for its server
`GET    /project-sessions/<id>/tickets/`, `POST`           the tickets it works, and handing it another
`POST   /project-sessions/<id>/base-branch/`             the branch its work starts from, before its first push
"""

from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response

from apps.projects.access import ProjectAccess
from apps.sandboxes.serializers import SandboxMachinesSerializer

from apps.sprints.models import ProjectSession, Task
from apps.sprints.utils.enums import ProjectSessionKind
from apps.sprints.serializers import (
    ChatHistoryQuerySerializer,
    ChatHistorySerializer,
    PostSessionMessageInputSerializer,
    ProjectSessionSerializer,
    SessionAppAddedSerializer,
    SessionAppPickSerializer,
    SessionProjectSerializer,
    SessionTaskSerializer,
    SessionTeammateSerializer,
    SessionWithTeammateSerializer,
    StartSessionSerializer,
    TaskMessageSerializer,
    TaskRunSerializer,
)
from apps.sprints.serializers.chat_codebase import ChatCodebaseSerializer
from apps.sprints.serializers.sandbox_rebuild import SandboxRebuildSerializer
from apps.sprints.serializers.task_usage import TaskUsageSerializer
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.utils.mutation_attempt import MutationAttempt
from apps.sprints.services.chats.chat_history_window import ChatHistoryWindow
from apps.sprints.services.chats.project_session_service import ProjectSessionService
from apps.sprints.services.chats.session_draft import SessionDraft
from apps.sprints.services.chats.task_to_chat import TaskToChat
from apps.sprints.services.task_usage import TaskUsage
from apps.sprints.views.session_artifact_ask import SessionArtifactAskMixin
from apps.sprints.views.session_base_branch import SessionBaseBranchMixin
from apps.sprints.views.session_preview_shot import SessionPreviewShotMixin
from apps.sprints.views.session_review import SessionReviewMixin
from apps.sprints.views.session_tickets import SessionTicketsMixin
from apps.sprints.views.session_app_files import SessionAppFilesMixin
from apps.sprints.views.task_branch_file_save import TaskBranchFileSaveMixin
from apps.sprints.views.task_branch_files import TaskBranchFilesMixin
from apps.sprints.views.task_branch_sync import TaskBranchSyncMixin
from apps.sprints.views.task_code_review import TaskCodeReviewMixin
from apps.sprints.views.task_design_review import TaskDesignReviewMixin
from apps.sprints.views.task_file_change import TaskFileChangeMixin
from apps.sprints.views.task_pr_files import TaskPrFilesMixin
from apps.sprints.views.task_pr_status import TaskPrStatusMixin
from apps.sprints.views.task_questions import TaskQuestionsMixin
from apps.sprints.views.task_pushes import TaskPushesMixin
from apps.sprints.views.task_qa import TaskQaMixin
from apps.sprints.views.task_run_output import TaskRunOutputMixin
from apps.sprints.views.task_agent_proposals import TaskAgentProposalsMixin
from apps.sprints.views.task_server_commands import TaskServerCommandsMixin

__all__ = ['ProjectSessionViewSet']

PROJECT = OpenApiParameter('project', str, required=True, description='The project whose chats')
AGENT = OpenApiParameter('agent_slug', str, required=True, description='The teammate the chats are with')
WITH_KIND = OpenApiParameter(
    'kind',
    str,
    enum=['devops', 'code', 'docs', 'security'],
    description='Only chats of this kind; every kind by default',
)
TASK = OpenApiParameter('task', str, required=True, description='The ticket the chats worked')
KIND = OpenApiParameter(
    'kind', str, enum=['devops', 'code', 'docs', 'security'], description='Which kind of chat; the agent by default'
)


class ProjectSessionViewSet(
    TaskRunOutputMixin,
    TaskBranchFilesMixin,
    TaskBranchFileSaveMixin,
    SessionAppFilesMixin,
    TaskPrFilesMixin,
    TaskPushesMixin,
    TaskBranchSyncMixin,
    TaskFileChangeMixin,
    TaskPrStatusMixin,
    TaskQaMixin,
    TaskDesignReviewMixin,
    TaskCodeReviewMixin,
    TaskAgentProposalsMixin,
    TaskServerCommandsMixin,
    TaskQuestionsMixin,
    SessionTicketsMixin,
    SessionPreviewShotMixin,
    SessionBaseBranchMixin,
    SessionReviewMixin,
    SessionArtifactAskMixin,
    viewsets.GenericViewSet,
):
    """For everyone on the project, DevOps and Security chats only for whoever manages it; each person sees their own
    chats."""

    permission_classes = [IsAuthenticated]
    serializer_class = ProjectSessionSerializer
    pagination_class = None

    def _scope(self, data) -> tuple:
        """The project, which the person must be on, and the kind of chat, which they must be allowed."""
        scope = SessionProjectSerializer(data=data)
        scope.is_valid(raise_exception=True)
        kind = scope.validated_data['kind']
        return self._allowed(scope.validated_data['project'], kind), kind

    def _allowed(self, project_id, kind: str = ''):
        project = ProjectAccess.require_project(self.request.user, project_id)
        if ProjectSessionKind.is_managers_only(kind):
            ProjectAccess.require_can_manage_project(self.request.user, project)
        return project

    def get_object(self) -> ProjectSession:
        session = (
            ProjectSession.objects.select_related('project')
            .filter(pk=self.kwargs.get('pk'), user=self.request.user, deleted_at__isnull=True)
            .first()
        )
        if session is None:
            raise NotFound('No such chat.')
        self._allowed(session.project_id, session.kind)
        return session

    @extend_schema(parameters=[PROJECT, KIND], responses={200: ProjectSessionSerializer(many=True)})
    def list(self, request: Request) -> Response:
        project, kind = self._scope(request.query_params)
        sessions = ProjectSessionService.history(project, request.user, kind)
        return Response(ProjectSessionSerializer(sessions, many=True).data)

    @extend_schema(parameters=[PROJECT, KIND, TASK], responses={200: ProjectSessionSerializer(many=True)})
    @action(detail=False, methods=['get'], url_path='worked-on')
    def worked_on(self, request: Request) -> Response:
        """The person's chats of the kind that worked a ticket of the project, the latest active first: where its work
        is."""
        asked = SessionTaskSerializer(data=request.query_params)
        asked.is_valid(raise_exception=True)
        project, kind = self._scope(request.query_params)
        sessions = ProjectSessionService.worked_on(project, request.user, kind, asked.validated_data['task'])
        return Response(ProjectSessionSerializer(sessions, many=True).data)

    @extend_schema(request=SessionTaskSerializer, responses={201: ProjectSessionSerializer})
    @action(detail=False, methods=['post'], url_path='task')
    def task(self, request: Request) -> Response:
        """A ticket of the project dropped on the person's chats: theirs to own when nobody does, a teammate picked for
        it when none is on it, and worked in a new chat of the kind, the ticket as its first message."""
        dropped = SessionTaskSerializer(data=request.data)
        dropped.is_valid(raise_exception=True)
        project, kind = self._scope(request.data)
        task = (
            Task.objects.select_related('sprint__project')
            .filter(pk=dropped.validated_data['task'], sprint__project=project)
            .first()
        )
        if task is None:
            raise NotFound('No such ticket on this project.')
        session = MutationAttempt.run(
            lambda: TaskToChat().hand_over(
                user=request.user,
                task=task,
                kind=kind,
                note=dropped.validated_data.get('note', ''),
                upload_ids=[str(each) for each in dropped.validated_data['upload_ids']],
            )
        )
        return Response(ProjectSessionSerializer(session).data, status=201)

    @extend_schema(request=StartSessionSerializer, responses={201: ProjectSessionSerializer})
    def create(self, request: Request) -> Response:
        """A new chat, started from one of the person's plain chats on the project when `origin_conversation` names it,
        with the id, base branch and apps its draft had in the studio."""
        asked = StartSessionSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        kind = asked.validated_data['kind']
        project = self._allowed(asked.validated_data['project'], kind)
        from apps.studio_apps.exceptions import AppRefused

        data = asked.validated_data
        draft = SessionDraft(id=data.get('id'), base_branch=data['base_branch'], app_ids=tuple(data['apps']))
        try:
            session = ProjectSessionService().start(project, request.user, kind, data.get('origin_conversation'), draft)
        except (TaskMutationError, AppRefused) as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ProjectSessionSerializer(session).data, status=201)

    @extend_schema(parameters=[PROJECT], responses={200: ProjectSessionSerializer(many=True)})
    @action(detail=False, methods=['get'], url_path='mine')
    def mine(self, request: Request) -> Response:
        """Every chat of the person's on the project, of every kind and with every teammate."""
        project, _kind = self._scope(request.query_params)
        return Response(
            ProjectSessionSerializer(ProjectSessionService.of_person(project, request.user), many=True).data
        )

    @extend_schema(parameters=[PROJECT, AGENT, WITH_KIND], responses={200: ProjectSessionSerializer(many=True)})
    @action(detail=False, methods=['get'], url_path='with')
    def with_teammate(self, request: Request) -> Response:
        """The person's chats with one teammate on the project, of one kind or every kind."""
        scope = SessionWithTeammateSerializer(data=request.query_params)
        scope.is_valid(raise_exception=True)
        project = self._allowed(scope.validated_data['project'])
        found = scope.validated_data
        sessions = ProjectSessionService.with_teammate(
            project, request.user, found['agent_slug'], found.get('kind', '')
        )
        return Response(ProjectSessionSerializer(sessions, many=True).data)

    @extend_schema(request=SessionWithTeammateSerializer, responses={201: ProjectSessionSerializer})
    @with_teammate.mapping.post
    def start_with_teammate(self, request: Request) -> Response:
        """A new, empty chat with a teammate, of the kind asked for or else of their own."""
        body = SessionWithTeammateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        project = self._allowed(body.validated_data['project'], body.validated_data.get('kind', ''))
        try:
            asked = body.validated_data
            session = ProjectSessionService().start_with(
                project, request.user, asked['agent_slug'], asked.get('kind', '')
            )
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ProjectSessionSerializer(session).data, status=201)

    @extend_schema(request=SessionTeammateSerializer, responses={200: ProjectSessionSerializer})
    @action(detail=True, methods=['post'], url_path='teammate')
    def teammate(self, request: Request, pk: str | None = None) -> Response:
        body = SessionTeammateSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            session = ProjectSessionService().change_teammate(self.get_object(), body.validated_data['agent_slug'])
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(ProjectSessionSerializer(session).data)

    @extend_schema(responses={200: ChatCodebaseSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='codebases', pagination_class=None, filter_backends=[])
    def codebases(self, request: Request, pk: str | None = None) -> Response:
        """The codebases the chat's Code tab can show: the repository, the apps it works on, and those it could."""
        from apps.studio_apps.builds.chat_codebases import ChatCodebases

        return Response(ChatCodebaseSerializer(ChatCodebases.of(self.get_object(), request.user), many=True).data)

    @extend_schema(parameters=[PROJECT, KIND], responses={200: ChatCodebaseSerializer(many=True)})
    @action(detail=False, methods=['get'], url_path='new-codebases', pagination_class=None, filter_backends=[])
    def new_codebases(self, request: Request) -> Response:
        """A new chat's codebases, before its first message makes it: the repository, and the apps it could work on."""
        from apps.studio_apps.builds.chat_codebases import ChatCodebases

        project, _kind = self._scope(request.query_params)
        return Response(ChatCodebaseSerializer(ChatCodebases.for_new(project, request.user), many=True).data)

    @extend_schema(request=SessionAppPickSerializer, responses={200: SessionAppAddedSerializer})
    @action(detail=True, methods=['post'], url_path='apps')
    def apps(self, request: Request, pk: str | None = None) -> Response:
        """A Studio app the chat works on too: one of its project's workspace's own that the person may change."""
        from apps.studio_apps.builds.app_builds import AppBuilds
        from apps.studio_apps.exceptions import AppRefused

        body = SessionAppPickSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            session = AppBuilds().add(self.get_object(), request.user, body.validated_data['app'])
        except AppRefused as exc:
            raise ValidationError({'app': exc.said}) from exc
        return Response(SessionAppAddedSerializer(session).data)

    @extend_schema(responses={200: ProjectSessionSerializer})
    @action(detail=True, methods=['delete'], url_path=r'apps/(?P<app_id>[^/.]+)')
    def app(self, request: Request, pk: str | None = None, app_id: str = '') -> Response:
        """A Studio app the chat no longer works on. Its folder stays in the sandbox, saved."""
        from apps.studio_apps.builds.app_builds import AppBuilds
        from apps.studio_apps.exceptions import AppRefused

        try:
            session = AppBuilds.remove(self.get_object(), app_id)
        except AppRefused as exc:
            raise ValidationError({'app': exc.said}) from exc
        return Response(ProjectSessionSerializer(session).data)

    def retrieve(self, request: Request, pk: str | None = None) -> Response:
        return Response(ProjectSessionSerializer(self.get_object()).data)

    def destroy(self, request: Request, pk: str | None = None) -> Response:
        ProjectSessionService().delete(self.get_object())
        return Response(status=204)

    @extend_schema(responses={200: TaskRunSerializer(many=True)})
    @action(detail=True, methods=['get'], url_path='runs', pagination_class=None)
    def runs(self, request: Request, pk: str | None = None) -> Response:
        runs = (
            ProjectSessionService.runs(self.get_object())
            .select_related('kept_trail')
            .defer('kept_trail__outputs', 'kept_trail__files')
        )
        return Response(TaskRunSerializer(runs, many=True).data)

    @extend_schema(parameters=[ChatHistoryQuerySerializer], responses={200: ChatHistorySerializer})
    @action(detail=True, methods=['get'], url_path='history', pagination_class=None)
    def history(self, request: Request, pk: str | None = None) -> Response:
        """The chat's newest turns up to `upto` and what was said among them, oldest first; `start` is where the
        next older page reads back from."""
        session = self.get_object()
        query = ChatHistoryQuerySerializer(data=request.query_params)
        query.is_valid(raise_exception=True)
        runs = (
            ProjectSessionService.runs(session)
            .select_related('kept_trail')
            .defer('kept_trail__outputs', 'kept_trail__files')
        )
        page = ChatHistoryWindow(**query.validated_data).page(runs, ProjectSessionService.messages(session))
        return Response({
            'runs': TaskRunSerializer(page.runs, many=True).data,
            'messages': TaskMessageSerializer(page.messages, many=True, context={'request': request}).data,
            'start': page.start,
        })

    @extend_schema(methods=['GET'], responses={200: TaskMessageSerializer(many=True)})
    @extend_schema(methods=['POST'], request=PostSessionMessageInputSerializer, responses={201: TaskMessageSerializer})
    @action(detail=True, methods=['get', 'post'], url_path='messages', pagination_class=None)
    def messages(self, request: Request, pk: str | None = None) -> Response:
        session = self.get_object()
        if request.method == 'GET':
            messages = ProjectSessionService.messages(session)
            return Response(TaskMessageSerializer(messages, many=True, context={'request': request}).data)
        body = PostSessionMessageInputSerializer(data=request.data)
        body.is_valid(raise_exception=True)
        try:
            message = ProjectSessionService().send(session, author=request.user, **body.validated_data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskMessageSerializer(message, context={'request': request}).data, status=201)

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='interrupt')
    def interrupt(self, request: Request, pk: str | None = None) -> Response:
        try:
            return Response(TaskRunSerializer(ProjectSessionService().interrupt(self.get_object())).data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='retry')
    def retry(self, request: Request, pk: str | None = None) -> Response:
        try:
            return Response(TaskRunSerializer(ProjectSessionService().try_again(self.get_object())).data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc

    @extend_schema(responses={200: TaskUsageSerializer})
    @action(detail=True, methods=['get'], url_path='usage', pagination_class=None, filter_backends=[])
    def usage(self, request: Request, pk: str | None = None) -> Response:
        return Response(TaskUsageSerializer(TaskUsage().summary(self.get_object())).data)

    @extend_schema(responses={200: SandboxMachinesSerializer})
    @action(detail=True, methods=['get'], url_path='sandboxes', pagination_class=None, filter_backends=[])
    def sandboxes(self, request: Request, pk: str | None = None) -> Response:
        from apps.sandboxes.services import SandboxMachines

        return Response(SandboxMachines().snapshot(self.get_object()))

    @extend_schema(request=None, responses={200: SandboxRebuildSerializer})
    @action(detail=True, methods=['post'], url_path='sandbox/rebuild')
    def rebuild_sandbox(self, request: Request, pk: str | None = None) -> Response:
        try:
            outcome = ProjectSessionService().rebuild(self.get_object())
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(SandboxRebuildSerializer({'outcome': outcome}).data)

    @extend_schema(request=None, responses={200: TaskRunSerializer})
    @action(detail=True, methods=['post'], url_path='stop')
    def stop(self, request: Request, pk: str | None = None) -> Response:
        try:
            return Response(TaskRunSerializer(ProjectSessionService().stop(self.get_object())).data)
        except TaskMutationError as exc:
            raise ValidationError({'detail': exc.said}) from exc
