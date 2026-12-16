"""A team workspace pays only with credits: no plan, no trial, no seats and no standing to lose. AI work runs on its
wallet; nothing else is gated by billing. Every other kind keeps its plan."""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.organizations.enums import OrganizationKind
from apps.organizations.__tests__.factories import make_workspace
from apps.projects.models import Project, SetupPath

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import CreditOnlyWorkspace
from apps.billing.mode import billing_mode_for
from apps.billing.models import Subscription
from apps.billing.plans import NO_PLAN_SLUG, PlanCatalog
from apps.billing.quota_resolution import TOP_UP, describe_quota, describe_quota_for_member, quota_action
from apps.billing.serializers import SubscriptionSerializer
from apps.billing.services import ExtraSeats, QuotaService, WorkspaceStanding
from apps.billing.__tests__.factories import expire_workspace, subject_of, topup_wallet


def a_team():
    return make_workspace(OrganizationKind.TEAM)


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamModeTests(TestCase):
    def test_should_read_a_team_as_credit_whatever_the_deployment_says(self) -> None:
        self.assertEqual(billing_mode_for(a_team()), 'credit')

    def test_should_read_other_kinds_as_the_deployment_says(self) -> None:
        self.assertEqual(billing_mode_for(make_workspace(OrganizationKind.SCHOOL)), 'plan')

    def test_should_say_credit_in_a_teams_subscription_payload_with_nothing_blocking_it(self) -> None:
        team = a_team()

        payload = SubscriptionSerializer(Subscription.objects.get(organization=team)).data

        self.assertEqual((payload['billing_mode'], payload['write_block']), ('credit', ''))


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamStartTests(TestCase):
    def test_should_start_a_team_active_on_no_plan_with_no_credits(self) -> None:
        team = a_team()

        sub = Subscription.objects.get(organization=team)
        self.assertEqual((sub.plan_slug, sub.status), (NO_PLAN_SLUG, SubscriptionStatus.ACTIVE))
        self.assertEqual(subject_of(team).wallet.purchased_balance, 0)


@override_settings(BILLING_ENABLED=True, BILLING_MODE='credit')
class CreditDeploymentStartTests(TestCase):
    def test_should_still_trial_a_personal_workspace_when_the_deployment_runs_on_credits(self) -> None:
        personal = make_workspace(OrganizationKind.PERSONAL)

        self.assertEqual(Subscription.objects.get(organization=personal).status, SubscriptionStatus.TRIALING)

    def test_should_start_a_team_with_no_credits_when_the_deployment_runs_on_credits(self) -> None:
        team = a_team()

        self.assertEqual(subject_of(team).wallet.purchased_balance, 0)


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamStandingTests(TestCase):
    def test_should_never_block_a_team_with_no_plan(self) -> None:
        team = a_team()
        expire_workspace(team)

        self.assertIsNone(WorkspaceStanding(subject_of(team)).refusal)

    def test_should_still_block_a_school_with_no_plan(self) -> None:
        school = make_workspace(OrganizationKind.SCHOOL)
        Subscription.objects.filter(organization=school).update(status=SubscriptionStatus.EXPIRED, plan_slug=NO_PLAN_SLUG)

        self.assertIsNotNone(WorkspaceStanding(subject_of(school)).refusal)

    def test_should_let_a_team_create_whatever_its_subscription_says(self) -> None:
        from utils.capabilities import Capabilities

        team = a_team()
        expire_workspace(team)

        self.assertTrue(Capabilities.for_user(team.created_by).allows('plan.can_create', organization=team))


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamAiCreditTests(TestCase):
    def setUp(self) -> None:
        self.team = a_team()
        self.subject = subject_of(self.team)

    def test_should_charge_ai_work_to_the_wallet(self) -> None:
        topup_wallet(self.subject, 100)

        QuotaService().spend_ai_credits(self.subject, 30)

        self.assertEqual(subject_of(self.team).wallet.purchased_balance, 70)

    def test_should_refuse_ai_work_at_nought_and_offer_a_top_up(self) -> None:
        result = QuotaService().check_ai_credits_available(self.subject, 1)

        self.assertFalse(result.allowed)
        self.assertEqual(quota_action(result), TOP_UP)
        self.assertNotIn('plan', describe_quota(result).lower())

    def test_should_ask_a_member_who_cannot_top_up_to_ask_for_credits_not_a_plan(self) -> None:
        result = QuotaService().check_ai_credits_available(self.subject, 1)

        sentence = describe_quota_for_member(result, self.team)

        self.assertIn('top up', sentence)
        self.assertNotIn('plan', sentence.lower())


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamPreviewTests(TestCase):
    def test_should_give_a_team_project_previews_with_no_plan_rules(self) -> None:
        from apps.previews.services.environments.preview_plan import PreviewPlan

        team = a_team()
        project = Project.objects.create(user=team.created_by, organization=team, name='Atlas', setup_path=SetupPath.NEW)

        plan = PreviewPlan.for_project(project)

        self.assertTrue(plan.allowed)
        self.assertIsNone(plan.plan)


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class TeamSellingTests(TestCase):
    def test_should_not_sell_a_team_a_plan(self) -> None:
        with self.assertRaises(CreditOnlyWorkspace):
            PlanCatalog.require_for_sale('team_plus', OrganizationKind.TEAM)

    def test_should_not_sell_a_team_extra_seats(self) -> None:
        with self.assertRaises(CreditOnlyWorkspace):
            ExtraSeats().set(a_team(), 2)

    def test_should_still_sell_a_school_its_plan(self) -> None:
        self.assertEqual(PlanCatalog.require_for_sale('school_starter', OrganizationKind.SCHOOL).slug, 'school_starter')
