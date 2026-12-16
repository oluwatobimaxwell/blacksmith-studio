"""The logging config, guarded at the two points where it goes quiet.

Both failure modes are silent: nothing errors, logs just stop arriving,
and you find out during the incident you needed them for. That is the
state this config was added to fix — there was no `LOGGING` block, so
Python's `lastResort` handler dropped everything below WARNING.
"""

from __future__ import annotations

import importlib
import logging
from unittest import mock

from django.conf import settings
from django.test import SimpleTestCase

import config.settings.base.logging as logging_settings


class LoggingSettingsTests(SimpleTestCase):
    def tearDown(self) -> None:
        importlib.reload(logging_settings)

    def test_should_keep_the_loggers_the_app_already_made(self) -> None:
        """Every module calls `logging.getLogger(__name__)` at import,
        which happens before this config is applied. Disabling existing
        loggers would silence essentially the whole codebase."""
        self.assertFalse(settings.LOGGING['disable_existing_loggers'])

    def test_should_not_drop_info(self) -> None:
        """The regression this config exists to fix: `lastResort` emits
        WARNING and above, so every `logger.info` in the codebase went
        nowhere.

        Asserted as "admits INFO" rather than "equals INFO". `LOG_LEVEL`
        is a supported override and turning it down to DEBUG is more
        verbose, not less — pinning the string fails whoever turned
        logging *up*, which is the opposite of what this guards."""
        root = settings.LOGGING['root']
        self.assertLessEqual(
            logging.getLevelNamesMapping()[root['level']], logging.INFO,
        )
        self.assertEqual(root['handlers'], ['console'])

    def test_should_give_only_root_a_handler(self) -> None:
        """Per-logger handlers alongside a root handler print every
        line twice. The levels are set here; the handling is root's."""
        for name, config in settings.LOGGING['loggers'].items():
            with self.subTest(logger=name):
                self.assertNotIn('handlers', config)

    def test_should_stamp_each_line_with_when_and_who(self) -> None:
        """`lastResort` wrote the message alone. Correlating a 5xx with
        the Postgres restart that caused it needs a timestamp, and
        knowing which subsystem spoke needs the logger name."""
        fmt = settings.LOGGING['formatters']['standard']['format']
        for field in ('asctime', 'levelname', 'name', 'message'):
            self.assertIn(field, fmt)

    def test_should_keep_sql_logging_opt_in(self) -> None:
        """One line per query — useful for an afternoon, ruinous as a
        default, and deliberately not tied to `DEBUG`."""
        for log_sql, expected in ((False, 'INFO'), (True, 'DEBUG')):
            with self.subTest(log_sql=log_sql):
                with mock.patch.object(
                    logging_settings, 'LOG_SQL', log_sql,
                ), mock.patch(
                    'config.settings.base.env.LOG_SQL', log_sql,
                ):
                    reloaded = importlib.reload(logging_settings)
                self.assertEqual(
                    reloaded.LOGGING['loggers']['django.db.backends']['level'],
                    expected,
                )
