"""`WorkspaceTestRunner` — tests keep the signup they were written against.

Production signup makes no workspace: a new user sets one up, or an
invite puts them in one. Most tests were written when signup made a
personal workspace for everyone, and the users they create need one to
own projects, pay for AI and hold a subscription. So under test every
new user still gets a personal workspace, made the way setup makes one.
Tests about setup itself turn that off with `no_signup_workspace()`.

It also leaves the reasoning decision to the fixed rules: the default
decider asks a live model, and a test that runs a chat turn must not
reach the network. Tests about deciding pass their own decider. For
the same reason the renderer service is off; tests mock `Renderer`.

And it keeps runs fast and quiet: a cheap password hasher, no error
reports to Sentry, and only warnings and errors in the log. With
`--keepdb` the parallel workers' databases are still cloned fresh, and
the rows the migrations seeded are put back after the run.
"""

from __future__ import annotations

from contextlib import contextmanager

from django.contrib.auth import get_user_model
from django.db.models.signals import post_save
from django.test.runner import DiscoverRunner

__all__ = ['WorkspaceTestRunner', 'no_signup_workspace']

_UID = 'tests.personal_workspace_on_signup'


def _personal_workspace_on_signup(sender, instance, created, raw=False, **kwargs) -> None:
    if not created or raw:
        return
    from apps.billing.services import BillingDefaultsService
    from apps.organizations.enums import OrganizationKind
    from apps.organizations.services import OrganizationService

    workspace = OrganizationService().create_workspace(owner=instance, kind=OrganizationKind.PERSONAL)
    BillingDefaultsService().seed_for_organization(workspace, created_by=instance)


def _connect() -> None:
    post_save.connect(_personal_workspace_on_signup, sender=get_user_model(), dispatch_uid=_UID)


@contextmanager
def no_signup_workspace():
    """Create users inside this the way production signs them up: with no
    workspace."""
    post_save.disconnect(sender=get_user_model(), dispatch_uid=_UID)
    try:
        yield
    finally:
        _connect()


def _isolate_instance_values() -> None:
    """The saved instance values are cached outside the database, so a test's
    rollback leaves them behind: each test starts with nothing saved, already
    cached, as a running server has its row (every write goes through
    `save`, which clears it). A test that may not use the database reads
    them as nothing saved."""
    from django.core.cache import cache
    from django.test import SimpleTestCase
    from django.test.testcases import DatabaseOperationForbidden

    from apps.instance.models import InstanceSettings
    from utils.instance import InstanceValues
    from utils.instance.instance_values import CACHE_SECONDS, EMPTY_ROW

    pre_setup = SimpleTestCase._pre_setup.__func__
    query = InstanceValues._query

    @classmethod
    def forgetting(cls):
        InstanceValues.forget()
        cache.set(InstanceSettings.CACHE_KEY, EMPTY_ROW, CACHE_SECONDS)
        return pre_setup(cls)

    def query_or_nothing() -> dict:
        try:
            return query()
        except DatabaseOperationForbidden:
            return EMPTY_ROW

    SimpleTestCase._pre_setup = forgetting
    InstanceValues._query = staticmethod(query_or_nothing)


class WorkspaceTestRunner(DiscoverRunner):
    def setup_test_environment(self, **kwargs) -> None:
        from django.conf import settings

        super().setup_test_environment(**kwargs)
        settings.REASONING_DECIDER = 'off'
        settings.RENDERER_URL = ''
        settings.BOX_BROWSER_URL = ''
        _connect()
        _isolate_instance_values()
        self._hash_passwords_fast()
        self._report_nothing()
        self._log_warnings_only()

    def setup_databases(self, **kwargs):
        """The main test database is kept with `--keepdb`, but the workers' copies are cloned from it fresh every
        run: kept, they would miss every migration since they were made. The rows the migrations seeded are kept
        aside, for `teardown_databases` to put back."""
        from django.db import connection
        from django.test.utils import setup_databases

        old_config = setup_databases(
            self.verbosity, self.interactive, time_keeper=self.time_keeper, keepdb=self.keepdb,
            debug_sql=self.debug_sql, parallel=0, **kwargs,
        )
        for index in range(self.parallel if self.parallel > 1 and old_config else 0):
            connection.creation.clone_test_db(suffix=str(index + 1), verbosity=self.verbosity, keepdb=False)
        # No test database is set up when no test uses one, and `connection` is then the real database.
        self._seeded = connection.creation.serialize_db_to_string() if self.keepdb and old_config else ''
        return old_config

    def teardown_databases(self, old_config, **kwargs) -> None:
        """A test that commits for real empties every table when it ends, the migrations' seeded rows with them, and
        a kept database would start the next run without them. The tables are emptied again first, without the
        post-migrate step that would make content types the saved ones clash with, and the id sequences are moved past
        the rows put back."""
        from django.apps import apps
        from django.core.management import call_command
        from django.core.management.color import no_style
        from django.db import connection

        if self._seeded:
            call_command('flush', verbosity=0, interactive=False, database=connection.alias, inhibit_post_migrate=True)
            connection.creation.deserialize_db_from_string(self._seeded)
            with connection.cursor() as cursor:
                for statement in connection.ops.sequence_reset_sql(no_style(), apps.get_models()):
                    cursor.execute(statement)
        super().teardown_databases(old_config, **kwargs)

    @staticmethod
    def _hash_passwords_fast() -> None:
        """Thousands of users are made under test, and the real hasher is slow on purpose."""
        from django.test.utils import override_settings

        override_settings(PASSWORD_HASHERS=['django.contrib.auth.hashers.MD5PasswordHasher']).enable()

    @staticmethod
    def _report_nothing() -> None:
        """Tests raise on purpose, and a development DSN would send each one to Sentry. An empty DSN, not None,
        because None falls back to the environment's."""
        import sentry_sdk

        sentry_sdk.init(dsn='')

    @staticmethod
    def _log_warnings_only() -> None:
        """Debug and info lines bury the test output. `assertLogs` still sees every level, as it sets its own."""
        import logging

        for name in ('', 'django', 'django.db.backends'):
            logging.getLogger(name).setLevel(logging.WARNING)
