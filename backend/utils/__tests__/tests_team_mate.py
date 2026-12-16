"""Who a row says did the thing.

A mutation an agent makes through a tool records both the agent and
the user it was acting for: the audit trail wants to know whose
project it was. So "is there a user on this row" and "who did this"
are different questions, and answering the second with the first is
what had the activity feed telling apprentices they had created
tickets the planner wrote overnight.
"""

from __future__ import annotations

from django.test import SimpleTestCase

from apps.users.models import CustomUser
from utils.models.team_mate import TeamMate


def _person() -> CustomUser:
    return CustomUser(
        pk=7, email='ada@x.io', first_name='Ada', last_name='Lovelace',
    )


class TeamMateTests(SimpleTestCase):
    def test_should_name_the_agent_when_it_acted_for_somebody(self) -> None:
        mate = TeamMate(user=_person(), agent_slug='lars')

        self.assertEqual(mate.kind, 'agent')
        self.assertEqual(mate.display_name, 'lars')
        self.assertEqual(mate.identifier, 'lars')

    def test_should_still_say_a_person_is_on_the_row(self) -> None:
        # `is_user` is literal on purpose: callers that sort humans
        # from agents, or ask who authorised a change, want the
        # person and the row still carries them.
        mate = TeamMate(user=_person(), agent_slug='lars')

        self.assertTrue(mate.is_user)
        self.assertTrue(mate.is_agent)
        self.assertIs(mate.user.pk, 7)

    def test_should_name_the_person_when_they_did_it_themselves(self) -> None:
        mate = TeamMate(user=_person())

        self.assertEqual(mate.kind, 'user')
        self.assertEqual(mate.display_name, 'Ada Lovelace')
        self.assertEqual(mate.identifier, '7')

    def test_should_fall_back_to_the_email_of_a_nameless_person(self) -> None:
        mate = TeamMate(user=CustomUser(pk=8, email='ada@x.io'))

        self.assertEqual(mate.display_name, 'ada@x.io')

    def test_should_call_an_empty_row_the_system(self) -> None:
        mate = TeamMate()

        self.assertEqual(mate.kind, 'system')
        self.assertEqual(mate.display_name, 'System')
        self.assertFalse(mate.is_set)
        self.assertFalse(bool(mate))
