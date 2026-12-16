"""`manage.py setup_code`: prints a new setup code, for an owner who lost the
one the installer printed. The old code stops working."""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.instance.services.setup_code import SetupCode


class Command(BaseCommand):
    help = 'Print a new setup code for the setup wizard. The previous code stops working.'

    def add_arguments(self, parser) -> None:
        parser.add_argument('--bare', action='store_true', help='Print the code alone, for a script.')

    def handle(self, *args, **options) -> None:
        code = SetupCode.issue()
        self.stdout.write(code if options['bare'] else f'Setup code: {code}')
