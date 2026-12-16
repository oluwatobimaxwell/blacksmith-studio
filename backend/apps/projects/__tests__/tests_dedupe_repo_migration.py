from __future__ import annotations

from datetime import timedelta

from django.test import SimpleTestCase
from django.utils import timezone

from apps.projects.services import RepoDedupe


class PickKeeperTests(SimpleTestCase):
    def test_complete_setup_wins_over_incomplete(self) -> None:
        now = timezone.now()
        rows = [
            {'id': 1, 'setup_status': 'incomplete', 'updated_at': now},
            {'id': 2, 'setup_status': 'complete', 'updated_at': now - timedelta(days=1)},
        ]
        keep, drop = RepoDedupe.pick_keeper(rows)
        self.assertEqual(keep, 2)
        self.assertEqual(drop, [1])

    def test_more_recent_wins_among_same_status(self) -> None:
        now = timezone.now()
        rows = [
            {'id': 1, 'setup_status': 'complete', 'updated_at': now - timedelta(days=2)},
            {'id': 2, 'setup_status': 'complete', 'updated_at': now},
            {'id': 3, 'setup_status': 'complete', 'updated_at': now - timedelta(days=1)},
        ]
        keep, drop = RepoDedupe.pick_keeper(rows)
        self.assertEqual(keep, 2)
        self.assertCountEqual(drop, [1, 3])

    def test_single_row_returns_no_drops(self) -> None:
        keep, drop = RepoDedupe.pick_keeper(
            [{'id': 7, 'setup_status': 'complete', 'updated_at': timezone.now()}],
        )
        self.assertEqual(keep, 7)
        self.assertEqual(drop, [])
