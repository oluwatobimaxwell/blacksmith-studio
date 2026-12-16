"""`subscribe_workspace`: a workspace put on a plan by hand, with the seats asked for and their credits."""

from __future__ import annotations

from io import StringIO

from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import TestCase

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace

from apps.billing.models import Subscription
from apps.billing.__tests__.factories import make_user
from apps.billing.plans import get_plan
from apps.billing.services import BillingSubjectService, MonthlyBundle, SeatUsage


def subscribe(workspace, *args: str) -> str:
    out = StringIO()
    call_command('subscribe_workspace', workspace.slug, *args, stdout=out)
    return out.getvalue()


class SubscribeWorkspaceTests(TestCase):
    def setUp(self) -> None:
        self.school = make_workspace(OrganizationKind.SCHOOL)

    def test_should_put_the_workspace_on_the_plan_for_the_months_asked(self) -> None:
        subscribe(self.school, '--plan', 'school_starter', '--months', '3')

        sub = Subscription.objects.get(organization=self.school)
        self.assertEqual((sub.plan_slug, sub.status, sub.provider_subscription_id, sub.trial_end), ('school_starter', 'active', '', None))
        self.assertEqual((sub.current_period_end - sub.current_period_start).days // 30, 3)

    def test_should_give_the_users_asked_for_with_their_credits(self) -> None:
        plan = get_plan('school_starter')

        out = subscribe(self.school, '--plan', 'school_starter', '--users', str(plan.included_seats + 4))

        self.assertEqual(SeatUsage().included(self.school), plan.included_seats + 4)
        subject = BillingSubjectService().for_organization(self.school)
        self.assertEqual(MonthlyBundle.credits(subject, plan), plan.monthly_credits + 4 * plan.extra_seat_credits)
        self.assertIn(f'of {plan.included_seats + 4} taken', out)

    def test_should_refuse_a_plan_for_another_kind_of_workspace(self) -> None:
        with self.assertRaisesMessage(CommandError, 'not offered to school workspaces'):
            subscribe(self.school, '--plan', 'hiring_pro')

    def test_should_refuse_a_team_which_pays_only_with_credits(self) -> None:
        with self.assertRaisesMessage(CommandError, 'pays only with credits'):
            subscribe(make_workspace(OrganizationKind.TEAM, owner=make_user(email='team@forge.dev')), '--plan', 'team_plus')

    def test_should_refuse_a_workspace_paying_through_a_vendor(self) -> None:
        subscribe(self.school, '--plan', 'school_starter')
        Subscription.objects.filter(organization=self.school).update(provider='stripe', provider_subscription_id='sub_1')

        with self.assertRaisesMessage(CommandError, 'Cancel that subscription first'):
            subscribe(self.school, '--plan', 'school_pro')

    def test_should_refuse_extra_trials_on_a_hiring_plan(self) -> None:
        hiring = make_workspace(OrganizationKind.HIRING)

        with self.assertRaisesMessage(CommandError, 'extra trials are bought per month'):
            subscribe(hiring, '--plan', 'hiring_starter', '--users', '20')

    def test_should_refuse_an_unknown_workspace(self) -> None:
        with self.assertRaisesMessage(CommandError, 'No workspace'):
            call_command('subscribe_workspace', 'nowhere', '--plan', 'team_plus')
