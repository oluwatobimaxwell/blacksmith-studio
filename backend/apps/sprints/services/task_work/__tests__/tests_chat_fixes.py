"""The PR block's fix button, as the turn that reads it sees it."""

from __future__ import annotations

from types import SimpleNamespace
from unittest import mock

from django.test import SimpleTestCase

from apps.sprints.services.task_work.conflict_fix import ConflictFix

TASK = SimpleNamespace(pk='t1')


class ConflictFixTests(SimpleTestCase):
    def test_should_merge_the_base_in_when_the_turn_was_asked_to(self) -> None:
        with mock.patch.object(ConflictFix, 'base_of', return_value='main'):
            self.assertEqual(ConflictFix.merge_in(['hi', ConflictFix.NOTE], TASK), 'main')

    def test_should_merge_nothing_for_any_other_turn(self) -> None:
        with mock.patch.object(ConflictFix, 'base_of', return_value='main') as base_of:
            self.assertEqual(ConflictFix.merge_in(['fix the button'], TASK), '')
        base_of.assert_not_called()

