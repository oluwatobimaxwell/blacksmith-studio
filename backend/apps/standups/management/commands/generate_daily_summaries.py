"""`generate_daily_summaries` — run the overnight standup pipeline by
hand, without waiting on the beat schedule or the `STANDUPS_ENABLED`
flag.

Generates one `DeveloperDailySummary` per active developer with activity
on the target day, for every active project (optionally scoped to one
org / project). Idempotent — re-running overwrites the same rows.

Usage:

    python manage.py generate_daily_summaries                 # yesterday-local, all orgs
    python manage.py generate_daily_summaries --date 2026-07-14
    python manage.py generate_daily_summaries --org <uuid>
    python manage.py generate_daily_summaries --project <uuid>
    python manage.py generate_daily_summaries --deliver       # also send the digests
"""

from __future__ import annotations

from datetime import date as date_cls

from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone


class Command(BaseCommand):
    help = (
        'Generate developer daily summaries for a date — a manual run of '
        'the overnight pipeline.'
    )

    def add_arguments(self, parser) -> None:
        parser.add_argument(
            '--date',
            help='Local date (YYYY-MM-DD) to summarize. Defaults to '
                 "yesterday in each org's timezone.",
        )
        parser.add_argument('--org', help='Limit to one organization id.')
        parser.add_argument('--project', help='Limit to one project id.')
        parser.add_argument(
            '--deliver',
            action='store_true',
            help='Also dispatch the developer + team digest emails afterwards.',
        )

    def handle(self, *args, **options) -> None:
        from apps.organizations.models import Organization
        from apps.projects.models import Project, ProjectStatus, SetupStatus

        from apps.standups.services import DailySummaryService, StandupScheduler

        explicit_date = self._parse_date(options.get('date'))
        now = timezone.now()
        scheduler = StandupScheduler()
        service = DailySummaryService()

        orgs = Organization.objects.active()
        if options.get('org'):
            orgs = orgs.filter(pk=options['org'])

        total_written = 0
        total_projects = 0
        for org in orgs.iterator():
            summary_date = explicit_date or scheduler.covered_day(org=org, now=now)
            projects = Project.objects.live_for(org)
            if options.get('project'):
                projects = projects.filter(pk=options['project'])

            for project in projects.iterator():
                written = service.summarize_project_day(
                    project=project, summary_date=summary_date,
                )
                total_written += written
                total_projects += 1
                self.stdout.write(
                    f'  {org.slug} · {project.name} [{summary_date}] '
                    f'→ {written} summaries',
                )

            if options['deliver']:
                self._deliver(org, summary_date)

        self.stdout.write(self.style.SUCCESS(
            f'Done — {total_written} summaries across {total_projects} projects.',
        ))

    def _deliver(self, org, summary_date) -> None:
        from apps.notifications.tasks import deliver_org_morning_digest

        result = deliver_org_morning_digest(
            str(org.id), summary_date.isoformat(),
        )
        self.stdout.write(f'  delivered {org.slug}: {result}')

    @staticmethod
    def _parse_date(raw: str | None) -> date_cls | None:
        if not raw:
            return None
        try:
            return date_cls.fromisoformat(raw)
        except ValueError as exc:
            raise CommandError(
                f'Invalid --date {raw!r}; expected YYYY-MM-DD.',
            ) from exc
