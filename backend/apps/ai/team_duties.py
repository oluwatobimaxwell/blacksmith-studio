from django.db import models

from apps.ai.agent_registry import agent_registry
from apps.ai.agent_roles import AgentRole


class TeamDuty(models.TextChoices):
    """The jobs somebody on the team is asked to do, by what the job is."""

    PLAN_SPRINTS = 'plan_sprints', 'Plans the sprint'
    REVIEW_PULL_REQUESTS = 'review_pull_requests', 'Reviews pull requests'
    UNBLOCK = 'unblock', 'Helps you get unblocked'
    TEST_TICKETS = 'test_tickets', 'Tests tickets'
    RELEASE_TICKETS = 'release_tickets', 'Merges finished tickets'


class TeamDuties:
    """Which role holds each duty: the one place that says who reviews a
    pull request, read by the review pipeline, the prompts and the copy
    alike. It loads no agent, so anything can import it."""

    HOLDERS: dict[str, str] = {
        TeamDuty.PLAN_SPRINTS: AgentRole.EM,
        TeamDuty.REVIEW_PULL_REQUESTS: AgentRole.STAFF,
        TeamDuty.UNBLOCK: AgentRole.TL,
        TeamDuty.TEST_TICKETS: AgentRole.QA,
        TeamDuty.RELEASE_TICKETS: AgentRole.DEVOPS,
    }

    @classmethod
    def role_for(cls, duty: str) -> str:
        return cls.HOLDERS[duty]

    @classmethod
    def slug_for(cls, duty: str) -> str:
        return agent_registry.slug_for_role(cls.role_for(duty))

    @classmethod
    def planner_slug(cls) -> str:
        """Who plans and runs the sprints."""
        return cls.slug_for(TeamDuty.PLAN_SPRINTS)

    @classmethod
    def reviewer_slug(cls) -> str:
        """Who reviews pull requests and runs walkthroughs."""
        return cls.slug_for(TeamDuty.REVIEW_PULL_REQUESTS)

    @classmethod
    def tester_slug(cls) -> str:
        """Who runs a ticket's test cases on its preview when its Test is automatic."""
        return cls.slug_for(TeamDuty.TEST_TICKETS)

    @classmethod
    def releaser_slug(cls) -> str:
        """Who checks a ticket's pull request and merges it when its Deploy is automatic."""
        return cls.slug_for(TeamDuty.RELEASE_TICKETS)

    @classmethod
    def of(cls, role_key: str) -> list[str]:
        return [str(duty) for duty, role in cls.HOLDERS.items() if role == role_key]
