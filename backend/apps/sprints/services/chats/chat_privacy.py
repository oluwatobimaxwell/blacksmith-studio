"""`ChatPrivacy` — a chat with a teammate is the person's who started it, alone."""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

from rest_framework.exceptions import PermissionDenied

if TYPE_CHECKING:
    from apps.users.models import CustomUser

    from apps.sprints.models import TaskMessage, TaskRun

__all__ = ['ChatPrivacy']

#: What a run says that anyone on the project may see: where it stands and when. Listed rather than its chat left
#: out, so a field added to a run later stays its chat's owner's until it is added here. Each chat field reads blank.
PUBLIC_RUN_FIELDS = (
    'id', 'chat', 'kind', 'state', 'phase', 'agent_slug', 'branch', 'commit_sha', 'pr_number', 'blocked_action',
    'started_at', 'ended_at', 'end_asked_at', 'stop_reason', 'created_at',
)
BLANK_CHAT_FIELDS: dict[str, Any] = {'message': '', 'summary': '', 'conversation': None, 'steps': [], 'connectors': []}


class ChatPrivacy:
    """A ticket's chat is whoever started it's alone, whatever happens to the ticket after: not other members', not
    the project's managers', not a later assignee's, who starts a chat of their own. A project session's is its
    person's. Everyone on the project still sees that the work is going on and where it stands: a run's public form
    keeps its state, phase and times, and drops its chat."""

    REFUSAL = 'This chat is private to whoever started it.'

    @staticmethod
    def owner_of(item: 'TaskRun | TaskMessage') -> Any:
        """Whose chat a run or a message is in: its chat's starter, or a project session's person. A ticket's row in
        no chat is nobody's, so nobody sees it."""
        from apps.sprints.utils.subject_ids import owner_id_of

        if item.chat_id:
            return item.chat.owner_id
        return owner_id_of(item.session) if item.session_id else None

    @classmethod
    def require(cls, user: 'CustomUser', owner_id: Any) -> None:
        """Refused unless `user` is the chat's owner."""
        if owner_id is None or owner_id != user.pk:
            raise PermissionDenied(cls.REFUSAL)

    @staticmethod
    def public_run(data: dict[str, Any]) -> dict[str, Any]:
        """A serialized run as anyone on the project sees it."""
        return {**{field: data[field] for field in PUBLIC_RUN_FIELDS if field in data}, **BLANK_CHAT_FIELDS}

    @classmethod
    def runs_for(cls, user: 'CustomUser', runs: Any) -> list[dict[str, Any]]:
        """Serialized runs as `user` may see them: whole where the run's chat is theirs, its public form elsewhere."""
        from apps.sprints.serializers import TaskRunSerializer

        runs = list(runs)
        data = TaskRunSerializer(runs, many=True).data
        return [each if cls.owner_of(run) == user.pk else cls.public_run(each) for run, each in zip(runs, data)]

    @classmethod
    def run_for(cls, user: 'CustomUser', run: 'TaskRun') -> dict[str, Any]:
        """A run as `user` may see it."""
        return cls.runs_for(user, [run])[0]
