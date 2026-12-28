from rest_framework import serializers

from apps.sprints.models import SessionTicket, TaskStatus

__all__ = ['SessionTicketSerializer']


class SessionTicketSerializer(serializers.ModelSerializer):
    """A ticket a chat has worked, as its list in the details shows it: which one, where it stands, and where it opens."""

    task_id = serializers.UUIDField(source='task.id', read_only=True)
    code = serializers.CharField(source='task.code', read_only=True)
    title = serializers.CharField(source='task.title', read_only=True)
    status = serializers.ChoiceField(source='task.status', choices=TaskStatus.choices, read_only=True)
    added_at = serializers.DateTimeField(source='created_at', read_only=True)
    #: The ticket's own pull request, when it went out apart from the chat's; null otherwise.
    pr_number = serializers.SerializerMethodField()
    pr_url = serializers.SerializerMethodField()
    #: The branch the ticket's own pull request is opened from.
    pr_branch = serializers.SerializerMethodField()

    class Meta:
        model = SessionTicket
        fields = ['id', 'task_id', 'code', 'title', 'status', 'added_at', 'pr_number', 'pr_url', 'pr_branch']
        read_only_fields = fields

    def get_pr_number(self, ticket: SessionTicket) -> int | None:
        return ticket.task.github_pr_number if self._has_own(ticket) else None

    def get_pr_url(self, ticket: SessionTicket) -> str | None:
        return (ticket.task.github_pr_url or None) if self._has_own(ticket) else None

    def get_pr_branch(self, ticket: SessionTicket) -> str | None:
        from apps.github.models import PullRequest

        if not self._has_own(ticket):
            return None
        pr = PullRequest.latest_for(ticket.task)
        return (pr.head_branch or None) if pr is not None else None

    @staticmethod
    def _has_own(ticket: SessionTicket) -> bool:
        from apps.sprints.services.chats.session_tickets import SessionTickets

        return SessionTickets.has_own_pull_request(ticket.task, ticket.session)
