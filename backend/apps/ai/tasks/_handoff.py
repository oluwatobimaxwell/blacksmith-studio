"""`HandoffTarget` — where an out-of-band job posts, and for whom.

Every hand-off task starts the same way: the thread to post into, the
project to read, the run to attribute the message to, the person who
asked. One resolver, so the guards stay identical across them.
"""

from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from apps.projects.models import Project
    from apps.users.models import CustomUser

    from apps.ai.models import AgentRun, Conversation

__all__ = ['HandoffTarget']

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class HandoffTarget:
    conversation: 'Conversation'
    project: 'Project'
    run: 'AgentRun | None'
    user: 'CustomUser | None'

    @classmethod
    def resolve(
        cls,
        *,
        job: str,
        conversation_id: str,
        project_id: str,
        run_id: str = '',
        user_id: int | None = None,
    ) -> 'HandoffTarget | None':
        """The rows behind the ids, or None with the miss logged under
        `job`. A missing run or user is ordinary and resolves to None
        on the target rather than failing it."""
        from apps.projects.models import Project
        from apps.users.models import CustomUser

        from apps.ai.models import AgentRun, Conversation

        conversation = Conversation.objects.filter(pk=conversation_id).first()
        project = Project.objects.filter(pk=project_id).first()
        if conversation is None or project is None:
            logger.warning(
                '%s: conversation=%s project=%s missing',
                job, conversation_id, project_id,
            )
            return None
        return cls(
            conversation=conversation,
            project=project,
            # Guarded rather than filtered blindly: `run_id` is empty
            # whenever the asking turn had no run, and an empty string
            # is not a UUID Django will look up.
            run=AgentRun.objects.filter(pk=run_id).first() if run_id else None,
            user=(
                CustomUser.objects.filter(pk=user_id).first()
                if user_id is not None else None
            ),
        )
