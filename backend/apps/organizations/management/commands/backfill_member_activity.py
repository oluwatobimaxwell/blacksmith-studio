"""Fill `Enrollment.last_active_at` from work done before anything was
recording it.

Written to be run once, by hand, across every organisation — so it
says what it is doing as it goes, and `--dry-run` answers the same
question without writing anything.

Safe to run while people are using the product, and safe to run twice:
only enrollments with no watermark are touched, so a member the stamp
has recorded since keeps the better answer.
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from apps.organizations.services import MemberActivityBackfill


class Command(BaseCommand):
    help = 'Backfill member activity watermarks from historical work.'

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            '--organization',
            dest='organization_id',
            default=None,
            help='Only this organisation. Defaults to all of them.',
        )
        parser.add_argument(
            '--dry-run',
            action='store_true',
            help='Report what would be filled and write nothing.',
        )

    def handle(self, *args, **options) -> None:
        dry_run = options.get('dry_run', False)
        if dry_run:
            self.stdout.write(self.style.WARNING('Dry run — nothing written.'))

        results = MemberActivityBackfill().run(
            organization_id=options.get('organization_id'),
            commit=not dry_run,
        )
        if not results:
            self.stdout.write('Nothing to do: every member has a watermark.')
            return

        for result in results:
            self.stdout.write(
                f'  {result.name}: {result.filled} of {result.pending} filled'
                + (f', {result.untouched} never started' if result.untouched else ''),
            )

        filled = sum(result.filled for result in results)
        untouched = sum(result.untouched for result in results)
        self.stdout.write(self.style.SUCCESS(
            f'{filled} member activity watermarks '
            f'{"would be " if dry_run else ""}filled '
            f'across {len(results)} organisations.',
        ))
        if untouched:
            self.stdout.write(
                f'{untouched} members have no history anywhere and stay '
                f'as never started.',
            )
