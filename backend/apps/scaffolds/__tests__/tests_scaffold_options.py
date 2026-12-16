"""What the CLI can be asked to write, over HTTP.

Two pickers are built from this: a backend and a frontend, from which
the shape falls out. Served rather than written out on the client
because the lists are the CLI's own, and a copy in TypeScript drifts
the day the CLI grows a framework. The copy that drifts is the one
offering something `blacksmith init` stops and asks about, and a
prompt on a worker is a run that writes nothing and reports success.
"""

from __future__ import annotations

from rest_framework.test import APITestCase

from apps.scaffolds.services import ScaffoldSpec
from apps.users.models import CustomUser

STACKS = '/api/scaffold/stacks/'


class ScaffoldOptionsApiTests(APITestCase):
    def setUp(self) -> None:
        self.user = CustomUser.objects.create_user(
            email='picker@example.com', password='x',
        )
        self.client.force_authenticate(self.user)

    def test_should_need_an_account(self) -> None:
        self.client.force_authenticate(None)

        self.assertEqual(self.client.get(STACKS).status_code, 401)

    def test_should_offer_exactly_what_the_cli_knows(self) -> None:
        body = self.client.get(STACKS).json()

        self.assertEqual(
            {row['value'] for row in body['backend_frameworks']},
            set(ScaffoldSpec.BACKEND_FRAMEWORKS),
        )
        self.assertEqual(
            {row['value'] for row in body['frontend_frameworks']},
            set(ScaffoldSpec.FRONTEND_FRAMEWORKS),
        )
        self.assertEqual(
            {row['value'] for row in body['project_types']},
            set(ScaffoldSpec.PROJECT_TYPES),
        )

    def test_should_offer_react_first_and_vue_beside_it(self) -> None:
        body = self.client.get(STACKS).json()

        self.assertEqual([row['value'] for row in body['frontend_frameworks']], ['react', 'vue'])
        self.assertEqual(body['frontend_frameworks'][1]['label'], 'Vue 3')

    def test_should_offer_the_cli_default_backend_first(self) -> None:
        # The first row is what the picker opens on, and opening on
        # anything but the CLI's own default would quietly change what
        # somebody who never touches the question gets.
        body = self.client.get(STACKS).json()

        self.assertEqual(
            body['backend_frameworks'][0]['value'],
            ScaffoldSpec.DEFAULT_BACKEND,
        )

    def test_should_say_each_one_in_words_a_reader_can_use(self) -> None:
        body = self.client.get(STACKS).json()

        express = next(
            row for row in body['backend_frameworks']
            if row['value'] == 'express'
        )
        self.assertEqual(express['label'], 'Express')
        self.assertIn('Prisma', express['stack'])
        self.assertTrue(express['blurb'])

    def test_should_say_which_halves_each_shape_writes(self) -> None:
        # The shape is not asked for directly: a reader picks a backend
        # and a frontend, and the client works back to the shape that
        # has those halves. Without these two flags it would need its
        # own copy of which shape means what.
        body = self.client.get(STACKS).json()
        halves = {
            row['value']: (row['has_backend'], row['has_frontend'])
            for row in body['project_types']
        }

        self.assertEqual(halves['fullstack'], (True, True))
        self.assertEqual(halves['backend'], (True, False))
        self.assertEqual(halves['frontend'], (False, True))

    def test_should_leave_neither_half_matching_no_shape(self) -> None:
        """Picking no backend and no frontend is a real answer, and the
        one that writes nothing. It works because no shape claims it,
        so this is the assertion that keeps it true."""
        body = self.client.get(STACKS).json()

        self.assertEqual(
            [
                row['value'] for row in body['project_types']
                if not row['has_backend'] and not row['has_frontend']
            ],
            [],
        )
