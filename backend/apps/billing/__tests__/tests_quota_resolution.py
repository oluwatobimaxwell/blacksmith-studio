"""What a blocked caller is told, and what they're offered.

A limit stated on its own leaves the reader stuck: it names a number
but not the lever, and says nothing about whether the lever is theirs.
These tests pin both halves — the sentence, and the resolution the
client turns into a button.
"""

from __future__ import annotations

from django.test import SimpleTestCase, TestCase, override_settings

from apps.billing.exceptions import QuotaCheckResult
from apps.billing.quota_resolution import (
    EDIT_BUDGET,
    TOP_UP,
    UPGRADE_PLAN,
    describe_quota,
    resolve_quota,
)
from apps.organizations.enums import ManagerRole, ManagerStatus
from apps.organizations.models import Organization, OrganizationManager
from apps.users.models import CustomUser


def _result(**over) -> QuotaCheckResult:
    base = {
        'allowed': False,
        'metric': 'project_budget',
        'current': 100,
        'limit': 100,
        'plan_slug': 'max',
        'period_kind': 'day',
    }
    base.update(over)
    return QuotaCheckResult(**base)


@override_settings(BILLING_MODE='credit')
class CreditModeCopyTests(SimpleTestCase):
    """Credit mode has no plan to upgrade, so the copy must not name
    one — the reader isn't on that system."""

    def test_should_not_mention_a_plan_for_a_project_budget(self) -> None:
        message = describe_quota(_result())

        self.assertNotIn('plan', message.lower())
        self.assertNotIn('max', message.lower())

    def test_should_name_the_project_rather_than_the_metric_slug(self) -> None:
        message = describe_quota(_result())

        self.assertNotIn('project_budget', message)
        self.assertIn('This project', message)
        self.assertIn('100', message)

    def test_should_speak_to_the_member_about_their_own_budget(self) -> None:
        message = describe_quota(_result(metric='member_budget'))

        self.assertIn("You've", message)
        self.assertIn('your daily budget', message)

    def test_should_speak_about_the_workspace_budget(self) -> None:
        message = describe_quota(_result(metric='org_budget'))

        self.assertIn('This workspace', message)
        self.assertIn('its daily budget', message)

    def test_should_say_when_a_daily_budget_frees_up(self) -> None:
        """Waiting is often the answer — but only if the reader knows
        whether that means tonight or three weeks."""
        message = describe_quota(_result(period_kind='day'))

        self.assertIn('daily budget', message)
        self.assertIn('resets tomorrow', message)

    def test_should_say_when_a_monthly_budget_frees_up(self) -> None:
        message = describe_quota(_result(period_kind='month'))

        self.assertIn('monthly budget', message)
        self.assertIn('resets on the 1st', message)

    def test_should_say_plainly_when_a_budget_never_resets(self) -> None:
        message = describe_quota(_result(period_kind='lifetime'))

        self.assertIn("doesn't reset", message)
        self.assertNotIn('daily', message)

    def test_should_not_leave_the_period_vague(self) -> None:
        self.assertNotIn('this period', describe_quota(_result()).lower())

    def test_should_not_show_the_ai_prefix_on_credits(self) -> None:
        """`ai_` is our namespacing, not the reader's word."""
        message = describe_quota(_result(metric='ai_credits', limit=50))

        self.assertNotIn('ai ', message.lower())
        self.assertIn('50 credits', message)

    def test_should_not_name_a_plan_for_a_non_budget_metric(self) -> None:
        """Even a plan-shaped quota mustn't cite a plan in credit
        mode — there is no upgrade to point at."""
        message = describe_quota(_result(metric='projects', limit=3))

        self.assertNotIn('plan', message.lower())


@override_settings(BILLING_MODE='plan')
class PlanModeCopyTests(TestCase):
    def test_should_still_name_the_plan_when_plans_govern(self) -> None:
        message = describe_quota(_result(metric='projects', limit=3))

        self.assertEqual(message, "You've used all 3 projects on the Max plan.")

    def test_should_say_a_plan_has_none_rather_than_that_none_are_used(self) -> None:
        message = describe_quota(_result(metric='live_previews', limit=0, plan_slug='trial'))

        self.assertNotIn('used all 0', message)
        self.assertIn("doesn't include any live previews", message)


@override_settings(BILLING_MODE='credit')
class ResolutionTests(TestCase):
    def setUp(self) -> None:
        self.owner = CustomUser.objects.create_user(
            email='budget-owner@example.com', password='x', first_name='O',
        )
        self.org = Organization.objects.create(
            name='Academy', slug='academy', created_by=self.owner,
        )

    def _manager(self, email: str, role: str) -> CustomUser:
        person = CustomUser.objects.create_user(
            email=email, password='x', first_name='M',
        )
        OrganizationManager.objects.create(
            organization=self.org, user=person, role=role,
            status=ManagerStatus.ACTIVE,
        )
        return person

    def test_should_offer_editing_the_budget_to_a_billing_manager(self) -> None:
        for role in (
            ManagerRole.OWNER, ManagerRole.ADMIN, ManagerRole.BILLING,
        ):
            with self.subTest(role=role):
                person = self._manager(f'{role}@example.com', role)

                resolution = resolve_quota(
                    _result(organization=self.org),
                    user=person, organization=self.org,
                )

                self.assertEqual(resolution.action, EDIT_BUDGET)
                self.assertTrue(resolution.allowed)

    def test_should_tell_an_instructor_who_to_ask(self) -> None:
        instructor = self._manager('tutor@example.com', ManagerRole.INSTRUCTOR)

        resolution = resolve_quota(
            _result(organization=self.org),
            user=instructor, organization=self.org,
        )

        self.assertEqual(resolution.action, EDIT_BUDGET)
        self.assertFalse(resolution.allowed)
        self.assertIn('billing manager', resolution.reason)

    def test_should_tell_a_plain_member_who_to_ask(self) -> None:
        member = CustomUser.objects.create_user(
            email='member@example.com', password='x', first_name='M',
        )

        resolution = resolve_quota(
            _result(organization=self.org), user=member, organization=self.org,
        )

        self.assertFalse(resolution.allowed)
        self.assertTrue(resolution.reason)

    def test_should_point_at_the_wallet_when_credits_run_out(self) -> None:
        """No plan to move to in credit mode — the wallet is the lever."""
        resolution = resolve_quota(
            _result(metric='ai_credits', has_topup_option=True,
                    organization=self.org),
            user=self.owner, organization=self.org,
        )

        self.assertEqual(resolution.action, TOP_UP)


@override_settings(BILLING_MODE='plan')
class PlanModeResolutionTests(TestCase):
    def test_should_offer_the_upgrade_when_plans_govern(self) -> None:
        user = CustomUser.objects.create_user(
            email='plan-user@example.com', password='x', first_name='P',
        )

        resolution = resolve_quota(
            _result(metric='projects', limit=3, suggested_plan_slug='plus'),
            user=user, organization=None,
        )

        self.assertEqual(resolution.action, UPGRADE_PLAN)
        self.assertTrue(resolution.allowed)


@override_settings(BILLING_MODE='plan')
class MemberRefusalTests(TestCase):
    """A learner refused by the school's plan can't change the plan, so
    the 402 must not hand them the sentence meant for whoever pays."""

    def setUp(self) -> None:
        from apps.organizations.services import OrganizationService

        self.owner = CustomUser.objects.create_user(email='owner@forge.dev', password='x', first_name='O')
        self.learner = CustomUser.objects.create_user(email='ada@forge.dev', password='x', first_name='Ada')
        self.org = OrganizationService().create_academy(name='AIONIQ Tech', owner=self.owner, billing_email='b@forge.dev')

    def payload(self, user):
        from apps.billing.quota_resolution import quota_402_payload

        return quota_402_payload(
            _result(metric='active_projects', limit=3, suggested_plan_slug='team_max', organization=self.org),
            user=user,
        )

    def test_should_tell_a_learner_whose_limit_it_is_and_who_to_ask(self) -> None:
        payload = self.payload(self.learner)

        self.assertEqual(
            payload['detail'],
            'AIONIQ Tech has reached its limit of 3 active projects. '
            'Ask an owner or admin of AIONIQ Tech to make room or change its plan.',
        )
        self.assertFalse(payload['resolution']['allowed'])

    def test_should_offer_the_owner_the_plan_change(self) -> None:
        payload = self.payload(self.owner)

        self.assertIn('on the', payload['detail'])
        self.assertTrue(payload['resolution']['allowed'])


@override_settings(BILLING_MODE='credit')
class SharedPayloadTests(SimpleTestCase):
    """Every quota-blocked endpoint returns the same body. The
    enrollment path used to build its own and sent `str(exc)` — the
    developer's string — as the user's sentence."""

    def test_should_never_send_the_developer_string(self) -> None:
        from apps.billing.quota_resolution import quota_402_payload

        payload = quota_402_payload(_result(metric='seats', limit=5))

        self.assertNotIn('Quota exceeded:', payload['detail'])
        self.assertNotIn('(', payload['detail'])

    def test_should_always_carry_a_resolution(self) -> None:
        from apps.billing.quota_resolution import quota_402_payload

        payload = quota_402_payload(_result())

        self.assertIn('action', payload['resolution'])
        self.assertIn('allowed', payload['resolution'])
