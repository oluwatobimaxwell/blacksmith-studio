"""A ticket's or a chat's pull request, as it last stood on GitHub: `GET …/<id>/pr/status/`, and read again on asking."""

from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework.decorators import action
from rest_framework.exceptions import NotFound, ValidationError
from rest_framework.request import Request
from rest_framework.response import Response

from apps.github.models import PullRequest
from apps.github.models.pull_request import PullRequestStatus
from apps.sprints.views.task_decision import TaskDecisionMixin
from apps.sprints.serializers import PrMergeAskSerializer, TaskMessageSerializer, TaskPrStatusSerializer


class TaskPrStatusMixin(TaskDecisionMixin):
    """For `TaskViewSet` and `ProjectSessionViewSet`: the state and CI checks the ticket or the chat shows. What
    was last read from GitHub, not a live call; webhooks keep it current
    and send each change on the project's channel."""

    @extend_schema(responses={200: TaskPrStatusSerializer})
    @action(detail=True, methods=['get'], url_path='pr/status', pagination_class=None, filter_backends=[])
    def pr_status(self, request: Request, pk: str | None = None) -> Response:
        from apps.github.services.pull_request_checks import PullRequestChecks
        from apps.github.tasks import refresh_pull_request_checks

        pr = self._pull_request()
        if pr is None:
            return Response({'pull_request': None})
        if pr.checked_at is None:
            # Never read yet, from before the checks were kept: read it now.
            refresh_pull_request_checks.delay(str(pr.pk))
        return Response(TaskPrStatusSerializer({'pull_request': PullRequestChecks.snapshot(pr)}).data)

    @extend_schema(request=None, responses={200: TaskPrStatusSerializer})
    @action(detail=True, methods=['post'], url_path='pr/status/refresh', pagination_class=None, filter_backends=[])
    def refresh_pr_status(self, request: Request, pk: str | None = None) -> Response:
        """Read the pull request and its checks from GitHub now, for whoever
        will not wait for the next webhook. Sent on the project's channel too."""
        from apps.github.services.pull_request_checks import PullRequestChecks
        from apps.github.tasks import refresh_pull_request_checks
        from clients.github import GithubClientError

        pr = self._pull_request()
        if pr is None:
            raise NotFound('No pull request is open for this work yet.')
        try:
            still_working_out = PullRequestChecks().refresh(pr)
        except GithubClientError:
            return Response({'detail': "GitHub didn't answer. Try again in a moment."}, status=502)
        if still_working_out:
            refresh_pull_request_checks.apply_async((str(pr.pk),), countdown=15)
        return Response(TaskPrStatusSerializer({'pull_request': PullRequestChecks.snapshot(pr)}).data)

    @extend_schema(request=PrMergeAskSerializer, responses={200: TaskPrStatusSerializer, 201: TaskMessageSerializer})
    @action(detail=True, methods=['post'], url_path='pr/merge', pagination_class=None, filter_backends=[])
    def merge_pr(self, request: Request, pk: str | None = None) -> Response:
        """A ticket's pull request merges at once, squashed, once it may (`MergeReadiness`); the refusal is the
        message. A chat's teammate is asked instead, for the chat's own or one of its tickets' (`ticket`, its id),
        and merges it with its tool."""
        from apps.sprints.models import ProjectSession

        subject = self._subject_to_decide(request)
        if isinstance(subject, ProjectSession):
            return self._ask_to_merge(request, subject)
        return self._merge_now(request, subject)

    @staticmethod
    def _merge_now(request: Request, subject) -> Response:
        from apps.github.services.pull_request_checks import PullRequestChecks
        from apps.github.services.pull_request_merge import MergeRefused, PullRequestMerge

        try:
            pr = PullRequestMerge().merge(actor=request.user, subject=subject)
        except MergeRefused as exc:
            raise ValidationError({'detail': exc.said}) from exc
        return Response(TaskPrStatusSerializer({'pull_request': PullRequestChecks.snapshot(pr)}).data)

    def _ask_to_merge(self, request: Request, session) -> Response:
        from apps.sprints.services.chats.session_tickets import SessionTickets
        from apps.sprints.services.task_work.merge_ask import MergeAsk

        asked = PrMergeAskSerializer(data=request.data)
        asked.is_valid(raise_exception=True)
        ticket_id = asked.validated_data.get('ticket')
        ticket = SessionTickets().ticket_by_id(session, ticket_id) if ticket_id else None
        if ticket_id and ticket is None:
            raise ValidationError({'ticket': 'This chat works no such ticket.'})
        pr = PullRequest.latest_for(ticket or session)
        if pr is None or pr.status != PullRequestStatus.OPEN:
            raise ValidationError({'detail': 'No open pull request to merge.'})
        return self._say(request, session, MergeAsk.note(pr, ticket.code if ticket else ''))

    @extend_schema(request=None, responses={201: TaskMessageSerializer})
    @action(detail=True, methods=['post'], url_path='pr/fix-conflicts', pagination_class=None, filter_backends=[])
    def fix_pr_conflicts(self, request: Request, pk: str | None = None) -> Response:
        """Ask the teammate, in the chat, to bring the branch up to date with
        its base: the base is merged in before the turn starts, and they
        resolve what it leaves in conflict."""
        from apps.sprints.services.task_work.conflict_fix import ConflictFix

        subject = self._subject_to_decide(request)
        pr = self._pull_request()
        if pr is None or pr.mergeable_state not in ('dirty', 'behind'):
            raise ValidationError({'detail': 'This pull request has no conflicts to fix.'})
        return self._say(request, subject, ConflictFix.NOTE)

    def _pull_request(self):
        return PullRequest.latest_for(self.get_object())
