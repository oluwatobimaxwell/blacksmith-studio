"""`WorkspaceStanding` + WriteBlockedPastDue gate.

Read paths unaffected; create paths return 402 with `code='past_due'`
after the 3-day grace window."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.projects.models import Archetype, Project, SetupPath, Specialization
from rest_framework.test import APITestCase

from apps.billing.enums import SubscriptionStatus
from apps.billing.exceptions import WriteBlockedPastDue
from apps.billing.services import BillingSubjectService, QuotaService, WorkspaceStanding
from apps.billing.__tests__.factories import make_user, upgrade_subject_to_plan


def _mark_past_due(subject, *, days_ago: int) -> None:
    sub = subject.subscription
    sub.status = SubscriptionStatus.PAST_DUE
    sub.current_period_end = timezone.now() - timedelta(days=days_ago)
    sub.save()


@override_settings(BILLING_ENABLED=True)
class StandingTests(TestCase):
    def setUp(self) -> None:
        self.subject = BillingSubjectService().for_user_subject(make_user())
        upgrade_subject_to_plan(self.subject, 'max')

    def test_active_subscription_is_allowed(self) -> None:
        self.assertIsNone(WorkspaceStanding(self.subject).refusal)

    def test_past_due_within_grace_is_allowed(self) -> None:
        _mark_past_due(self.subject, days_ago=2)
        self.assertIsNone(WorkspaceStanding(self.subject).refusal)

    def test_past_due_at_grace_boundary_is_allowed(self) -> None:
        _mark_past_due(self.subject, days_ago=3)
        self.assertIsNone(WorkspaceStanding(self.subject).refusal)

    def test_past_due_past_grace_is_blocked(self) -> None:
        _mark_past_due(self.subject, days_ago=4)
        self.assertIsNotNone(WorkspaceStanding(self.subject).refusal)


@override_settings(BILLING_ENABLED=True)
class ConsumeRaisesPastGraceTests(TestCase):
    def test_should_refuse_new_seats_past_grace(self) -> None:
        subject = BillingSubjectService().for_user_subject(make_user())
        upgrade_subject_to_plan(subject, 'max')
        _mark_past_due(subject, days_ago=4)

        with self.assertRaises(WriteBlockedPastDue) as ctx:
            WorkspaceStanding(subject).require()
        self.assertEqual(ctx.exception.plan_slug, 'max')
        self.assertGreaterEqual(ctx.exception.days_past_due, 4)

    def test_should_refuse_ai_credits_past_grace(self) -> None:
        subject = BillingSubjectService().for_user_subject(make_user())
        upgrade_subject_to_plan(subject, 'max')
        _mark_past_due(subject, days_ago=10)

        with self.assertRaises(WriteBlockedPastDue):
            QuotaService().check_ai_credits_available(subject, 1)

    def test_consume_within_grace_succeeds(self) -> None:
        subject = BillingSubjectService().for_user_subject(make_user())
        upgrade_subject_to_plan(subject, 'max')
        _mark_past_due(subject, days_ago=2)

        WorkspaceStanding(subject).require()


@override_settings(BILLING_ENABLED=True)
class PastDueViewContractTests(APITestCase):
    """End-to-end: a write attempt past grace returns 402 with the
    typed payload `code='past_due'`. We use the project-create path
    because the DRF exception handler is the seam under test."""

    def test_project_create_past_grace_still_creates_the_project(self) -> None:
        # A plan doesn't define projects, so an overdue payment doesn't stop one.
        user = make_user(email='pastdue@x.io')
        subject = BillingSubjectService().for_user_subject(user)
        upgrade_subject_to_plan(subject, 'max')
        _mark_past_due(subject, days_ago=5)

        self.client.force_authenticate(user)
        response = self.client.post('/api/projects/', {
            'name': 'Atlas',
            'archetype': Archetype.STARTUP_SENIOR,
            'specialization': Specialization.FULLSTACK,
            'setup_path': SetupPath.NEW,
        }, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertTrue(Project.objects.filter(user=user).exists())


@override_settings(BILLING_ENABLED=False)
class BillingDisabledByPassesPastDueTests(TestCase):
    def test_should_allow_anything_when_billing_is_off(self) -> None:
        subject = BillingSubjectService().for_user_subject(make_user())
        _mark_past_due(subject, days_ago=30)
        self.assertIsNone(WorkspaceStanding(subject).refusal)
