"""The test runner keeps the seeded rows of a kept test database, and never touches the real one."""

from __future__ import annotations

from unittest import mock

from django.db import connection
from django.test import SimpleTestCase

from config.test_runner import WorkspaceTestRunner


class KeptDatabaseTests(SimpleTestCase):
    def setup(self, old_config: list) -> mock.Mock:
        runner = WorkspaceTestRunner(keepdb=True, parallel=4, verbosity=0)
        with (
            mock.patch('django.test.utils.setup_databases', return_value=old_config),
            mock.patch.object(connection.creation, 'serialize_db_to_string', return_value='[]') as snapshot,
            mock.patch.object(connection.creation, 'clone_test_db') as clone,
        ):
            runner.setup_databases(aliases=set())
        self.runner, self.clone = runner, clone
        return snapshot

    def test_should_leave_the_real_database_alone_when_no_test_uses_one(self) -> None:
        snapshot = self.setup(old_config=[])

        snapshot.assert_not_called()
        self.clone.assert_not_called()
        with mock.patch('django.core.management.call_command') as command, mock.patch(
            'django.test.runner.DiscoverRunner.teardown_databases',
        ):
            self.runner.teardown_databases([])
        command.assert_not_called()

    def test_should_keep_the_seeded_rows_of_the_test_database_it_set_up(self) -> None:
        snapshot = self.setup(old_config=[(connection, 'blacksmith', True)])

        snapshot.assert_called_once()
        self.assertEqual(self.clone.call_count, 4)
        self.assertEqual(self.runner._seeded, '[]')
