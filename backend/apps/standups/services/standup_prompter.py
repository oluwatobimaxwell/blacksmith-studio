"""`StandupPrompter` — the EM's daily async standup, asked in #standups."""

from __future__ import annotations

import logging
from datetime import date, datetime

from apps.ai.agent_roles import AgentRole
from apps.ai.models import Conversation, ConversationKind, Message, MessageRole
from apps.sprints.models import Sprint, SprintStatus
from utils.timezones import day_bounds_utc, resolve_zone

logger = logging.getLogger(__name__)

__all__ = ['StandupPrompter']


class StandupPrompter:
    """Once a working day of a running sprint, at the start of the team's
    morning, the EM asks the standup questions in #standups. Replies are
    answered there like any message, which is where the EM records what
    they show.

    The hour, the working days and the wording are the same for every
    workspace; issue #14 makes them a workspace setting."""

    CHANNEL_TITLE = 'standups'
    LOCAL_HOUR = 9
    WORKING_DAYS = range(0, 5)
    PROMPT = (
        "Morning. Quick async standup: what did you ship yesterday, what "
        "are you picking up today, and what's in your way? A line each is plenty."
    )

    def run(self, now: datetime) -> int:
        """Ask in every project whose morning it is. Answers how many were asked."""
        asked = 0
        for sprint in Sprint.objects.filter(status=SprintStatus.ACTIVE).select_related('project__organization', 'project__user'):
            local = now.astimezone(resolve_zone(self._zone(sprint)))
            if self._is_due(sprint, local) and self.prompt(sprint, local.date()):
                asked += 1
        return asked

    def prompt(self, sprint: Sprint, today: date) -> bool:
        """Post the prompt in the sprint's #standups, once a day."""
        channel = Conversation.objects.filter(
            project=sprint.project, kind=ConversationKind.CHANNEL, title=self.CHANNEL_TITLE,
        ).first()
        run = channel.agent_runs.filter(agent_slug=self._em_slug()).first() if channel else None
        if run is None:
            logger.info('standups: project %s has no #standups with the EM in it', sprint.project_id)
            return False
        start, end = day_bounds_utc(today, self._zone(sprint))
        if channel.messages.filter(produced_by_run=run, created_at__gte=start, created_at__lt=end,
                                   content_blocks__0__text=self.PROMPT).exists():
            return False
        Message.objects.create(
            conversation=channel, role=MessageRole.ASSISTANT,
            content_blocks=[{'type': 'text', 'text': self.PROMPT}], produced_by_run=run,
        )
        return True

    def _is_due(self, sprint: Sprint, local: datetime) -> bool:
        return (
            local.hour == self.LOCAL_HOUR
            and local.weekday() in self.WORKING_DAYS
            and sprint.start_date <= local.date() <= sprint.end_date
        )

    @staticmethod
    def _zone(sprint: Sprint) -> str:
        project = sprint.project
        org = getattr(project, 'organization', None)
        return (org.timezone if org else '') or getattr(project.user, 'timezone', '') or 'UTC'

    @staticmethod
    def _em_slug() -> str:
        from apps.ai.agent_registry import agent_registry

        return agent_registry.slug_for_role(AgentRole.EM)
