"""Connection tuning resolves the same way in every environment.

The rule these guard — a persistent connection always comes with a
health check — only fails where connections live long enough to be
lost, which is never in dev or CI. `base/database.py` says why it
matters; this says it stays true.
"""

from __future__ import annotations

import importlib
from unittest import mock

from django.test import SimpleTestCase

import config.settings.base.database as database

# `(env, expected CONN_MAX_AGE)` for each branch that reaches postgres.
POSTGRES_ENVS = [
    ({'DATABASE_URL': 'postgres://u:p@db:5432/blacksmith'}, 600),
    ({'DB_NAME': 'blacksmith'}, 600),
    ({'DB_NAME': 'blacksmith', 'DB_TRANSACTION_POOLER': True}, 0),
    ({'DB_NAME': 'blacksmith', 'ROLE': 'web'}, 0),
]


def _load(**env) -> dict:
    """Resolve `DATABASES['default']` as the settings module would.

    Only the names that steer the branch are patched; the rest of
    the `DB_*` family is copied into the config verbatim and nothing
    asserts on it.
    """
    with mock.patch.multiple(
        'config.settings.base.env',
        DATABASE_URL=env.get('DATABASE_URL', ''),
        DB_NAME=env.get('DB_NAME', ''),
        DB_TRANSACTION_POOLER=env.get('DB_TRANSACTION_POOLER', False),
        DB_CONN_MAX_AGE=env.get('DB_CONN_MAX_AGE', 600),
        ROLE=env.get('ROLE', 'worker'),
    ):
        return importlib.reload(database).DATABASES['default']


class DatabaseSettingsTests(SimpleTestCase):
    def tearDown(self) -> None:
        # The module mutates import-time globals; leave it as the rest
        # of the suite found it.
        importlib.reload(database)

    def test_should_pair_persistence_with_a_health_check(self) -> None:
        """The invariant, as one statement: a connection is held open
        only if something checks it is still alive. A future branch
        that raises `CONN_MAX_AGE` without the check fails here rather
        than in somebody's request."""
        for env, expected_max_age in POSTGRES_ENVS:
            with self.subTest(env=sorted(env)):
                default = _load(**env)
                self.assertEqual(default['CONN_MAX_AGE'], expected_max_age)
                self.assertIs(
                    default.get('CONN_HEALTH_CHECKS', False),
                    expected_max_age > 0,
                )

    def test_should_drop_persistence_behind_a_transaction_pooler(self) -> None:
        """PgBouncer multiplexes, so holding a connection defeats it —
        and the session-stability assumptions go with it."""
        default = _load(DB_NAME='blacksmith', DB_TRANSACTION_POOLER=True)
        self.assertTrue(default['DISABLE_SERVER_SIDE_CURSORS'])
        self.assertIsNone(default['OPTIONS']['prepare_threshold'])

    def test_should_take_the_hold_time_from_the_environment(self) -> None:
        """An idle connection still occupies one of the database's
        `max_connections`, and how many the app may hold depends on how
        many nodes are up. That is an operational number, so it has to
        be changeable without shipping code."""
        default = _load(DB_NAME='blacksmith', DB_CONN_MAX_AGE=60)
        self.assertEqual(default['CONN_MAX_AGE'], 60)
        self.assertTrue(default['CONN_HEALTH_CHECKS'])

    def test_should_name_each_connection_for_its_part_of_the_stack(self) -> None:
        self.assertEqual(_load(DB_NAME='blacksmith', ROLE='beat')['OPTIONS']['application_name'], 'blacksmith-beat')

    def test_should_keep_the_pooler_at_zero_whatever_the_env_says(self) -> None:
        """Transaction pooling and persistent connections are mutually
        exclusive: holding one defeats the pooler it is talking to."""
        default = _load(
            DB_NAME='blacksmith',
            DB_TRANSACTION_POOLER=True,
            DB_CONN_MAX_AGE=600,
        )
        self.assertEqual(default['CONN_MAX_AGE'], 0)

    def test_should_leave_sqlite_alone(self) -> None:
        """No server to lose a connection to."""
        default = _load()
        self.assertIn('sqlite3', default['ENGINE'])
        self.assertNotIn('CONN_HEALTH_CHECKS', default)
        self.assertNotIn('CONN_MAX_AGE', default)
