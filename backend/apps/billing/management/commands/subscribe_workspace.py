"""Put a workspace on a plan by hand, with no checkout: for a plan paid out of band, or given.

`--users` is the seats in all, the plan's own and extra ones beyond them, which count as paid. Without it the
workspace has the plan's own seats. Nothing renews or ends it: run it again to extend or change it.

Usage:
  python manage.py subscribe_workspace forge-labs --plan team_plus --users 10
  python manage.py subscribe_workspace lagos-code --plan school_pro --users 80 --months 12
"""

from __future__ import annotations

from django.core.management.base import BaseCommand, CommandError

from apps.organizations.models import Organization

from apps.billing.plans import UnknownPlanSlug
from apps.billing.services import ManualSubscription


class Command(BaseCommand):
    help = 'Put a workspace on a plan by hand, with no checkout.'

    def add_arguments(self, parser) -> None:
        parser.add_argument('workspace', help='The workspace slug.')
        parser.add_argument('--plan', required=True, help='The plan slug, e.g. team_plus.')
        parser.add_argument('--users', type=int, help="Seats in all. Default: the plan's own.")
        parser.add_argument('--months', type=int, default=1, help='How long the period runs. Default: 1.')

    def handle(self, *args, workspace: str, plan: str, users: int | None, months: int, **options) -> None:
        if months < 1 or (users is not None and users < 0):
            raise CommandError('--months must be at least 1 and --users at least 0.')
        organization = Organization.objects.filter(slug=workspace).first()
        if organization is None:
            raise CommandError(f'No workspace with slug {workspace!r}.')
        try:
            result = ManualSubscription().subscribe(organization, plan_slug=plan, users=users, months=months)
        except (UnknownPlanSlug, ValueError) as exc:
            raise CommandError(str(exc)) from exc

        sub = result.subscription
        seats = 'no cap' if result.seats is None else f'{result.seats_taken} of {result.seats} taken'
        self.stdout.write(self.style.SUCCESS(
            f'{organization.slug} ({organization.kind}) is on {sub.plan_slug} until '
            f'{sub.current_period_end:%Y-%m-%d}. Seats: {seats}.'
        ))
