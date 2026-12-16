"""The one actor shape every surface renders.

What it has to get right is which of the two names a row carrying both
gets: an agent's work records the user it acted for, and the feed is
read by that user.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.ai.__tests__._stand_in_team import StandInTeam
from apps.users.models import CustomUser
from apps.users.serializers import ActorSerializer
from utils.models.team_mate import TeamMate


def _person() -> CustomUser:
    return CustomUser(
        pk=7, email='ada@x.io', first_name='Ada', last_name='Lovelace',
    )


class ActorSerializerTests(StandInTeam, SimpleTestCase):
    def test_should_render_the_agent_that_acted_for_somebody(self) -> None:
        data = ActorSerializer(
            TeamMate(user=_person(), agent_slug='lars'),
        ).data

        self.assertEqual(data['kind'], 'agent')
        self.assertNotEqual(data['name'], 'Ada Lovelace')

    def test_should_carry_the_agents_role_and_none_for_a_person(self) -> None:
        agent = ActorSerializer(TeamMate(user=_person(), agent_slug='adaeze')).data
        person = ActorSerializer(TeamMate(user=_person())).data

        self.assertEqual((agent['role'], person['role']), ('Engineering Manager', ''))

    def test_should_render_a_person_who_acted_for_themselves(self) -> None:
        data = ActorSerializer(TeamMate(user=_person())).data

        self.assertEqual(data['kind'], 'user')
        self.assertEqual(data['name'], 'Ada Lovelace')
        self.assertEqual(data['email'], 'ada@x.io')

    def test_should_render_nothing_for_a_row_with_no_actor(self) -> None:
        # Through `to_representation` rather than `.data`: DRF wraps
        # the latter in a dict type that cannot hold the `None` a
        # parent serializer's `allow_null` is there to receive.
        rendered = ActorSerializer().to_representation(TeamMate())

        self.assertIsNone(rendered)
