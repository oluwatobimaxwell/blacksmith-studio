"""`bounded_int` — a number off the query string, not to be trusted."""

from __future__ import annotations

from django.test import TestCase
from rest_framework.test import APIRequestFactory

from utils.query_params import bounded_int


def _request(query: str = ''):
    return APIRequestFactory().get(f'/x/?{query}')


class BoundedIntTests(TestCase):
    def _read(self, query: str = '') -> int:
        request = _request(query)
        # DRF's `query_params` lives on its own Request wrapper; the
        # factory hands back Django's, which carries the same mapping
        # under a different name.
        request.query_params = request.GET
        return bounded_int(request, 'limit', default=5, maximum=20)

    def test_should_give_the_default_when_nobody_asked(self) -> None:
        self.assertEqual(self._read(), 5)

    def test_should_give_what_was_asked_for(self) -> None:
        self.assertEqual(self._read('limit=10'), 10)

    def test_should_refuse_to_be_asked_for_everything(self) -> None:
        # The ceiling is the point: an unbounded limit is an invitation
        # to ask one endpoint for every row it can reach.
        self.assertEqual(self._read('limit=100000'), 20)

    def test_should_not_return_an_empty_list_on_request(self) -> None:
        self.assertEqual(self._read('limit=0'), 1)
        self.assertEqual(self._read('limit=-4'), 1)

    def test_should_shrug_at_nonsense_rather_than_refuse(self) -> None:
        # A mistyped limit wants the usual page, not a 400. Nothing
        # downstream depends on the reader spelling it correctly.
        self.assertEqual(self._read('limit=ten'), 5)
        self.assertEqual(self._read('limit='), 5)
