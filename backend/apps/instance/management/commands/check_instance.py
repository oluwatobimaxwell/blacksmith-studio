"""`manage.py check_instance`: the instance's checklist, in the terminal.

The installer runs it with `--required` before printing the address. Exits
1 when a required check fails, so a script can stop on it.
"""

from __future__ import annotations

import json
import sys

from django.core.management.base import BaseCommand

from apps.instance.services.checks import CheckKind, CheckStatus, InstanceChecks

MARKS = {CheckStatus.PASSED: 'ok  ', CheckStatus.WARNING: 'warn', CheckStatus.FAILED: 'FAIL'}


class Command(BaseCommand):
    help = "Check that everything the instance needs is there, and say how to fix what is not."

    def add_arguments(self, parser) -> None:
        parser.add_argument('--required', action='store_true', help='Run only the checks setup cannot finish without.')
        parser.add_argument('--json', action='store_true', help='Print the results as JSON.')
        parser.add_argument(
            '--only', default='', help='Run only these checks, by key, comma-separated: such as database,vector_extension.',
        )

    def handle(self, *args, **options) -> None:
        keys = tuple(key.strip() for key in options['only'].split(',') if key.strip())
        results = InstanceChecks().run(kind=CheckKind.REQUIRED if options['required'] else None, keys=keys)
        if options['json']:
            self.stdout.write(json.dumps([result.as_dict() for result in results], indent=2))
        else:
            for result in results:
                self.stdout.write(f'[{MARKS[result.status]}] {result.group.label}: {result.title}. {result.finding}')
                if result.fix:
                    self.stdout.write(f'       Fix: {result.fix}')
        if any(result.blocks_setup for result in results):
            sys.exit(1)
