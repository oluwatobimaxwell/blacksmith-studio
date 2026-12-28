"""Who holds each duty, read from one table."""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.ai.agent_registry import agent_registry
from apps.ai.serializers import AgentSerializer
from apps.ai.team_duties import TeamDuties, TeamDuty


class TeamDutiesTests(StandInTeam, SimpleTestCase):
    def test_should_name_the_staff_engineer_as_the_pull_request_reviewer(self) -> None:
        self.assertEqual(TeamDuties.slug_for(TeamDuty.REVIEW_PULL_REQUESTS), agent_registry.for_role('staff').slug)

    def test_should_list_an_agents_duties_with_its_role(self) -> None:
        data = AgentSerializer(agent_registry.for_role('staff')).data

        self.assertEqual((data['role_key'], data['duties']), ('staff', ['review_pull_requests']))

    def test_should_give_an_agent_without_a_duty_an_empty_list(self) -> None:
        self.assertEqual(AgentSerializer(agent_registry.for_role('designer')).data['duties'], [])
