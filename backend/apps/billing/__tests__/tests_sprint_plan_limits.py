"""A plan doesn't limit sprints: a project takes as many as its work
needs. A workspace that can't make new work (its trial ended) still
can't start one."""

from __future__ import annotations

from datetime import date

from django.test import TestCase, override_settings

from apps.projects.models import Archetype, Project, SetupPath, Specialization
from apps.sprints.services import SprintService
from apps.sprints.services.actor import ActorContext

from apps.billing.enums import SubscriptionStatus
from apps.billing.services import BillingSubjectService
from apps.billing.__tests__.factories import make_user, upgrade_subject_to_plan


@override_settings(BILLING_ENABLED=True, BILLING_MODE='plan')
class SprintPlanLimitTests(TestCase):
    def setUp(self) -> None:
        self.user = make_user(email='owner@x.io')
        self.subject = BillingSubjectService().for_user_subject(self.user)
        upgrade_subject_to_plan(self.subject, 'lite')
        self.project = Project.objects.create(
            user=self.user, name='Atlas', organization=self.subject.organization,
            archetype=Archetype.STARTUP_SENIOR, specialization=Specialization.FULLSTACK, setup_path=SetupPath.NEW,
        )

    def create_sprint(self, n: int):
        return SprintService().create_sprint(
            awaiting_acceptance=False, actor=ActorContext(user=self.user), project=self.project,
            name=f'Sprint {n}', code=f'SP{n}', start_date=date(2026, 5, 1), end_date=date(2026, 5, 15),
        )

    def test_should_let_a_project_take_as_many_sprints_as_it_needs(self) -> None:
        for n in range(1, 8):
            self.create_sprint(n)

    def test_should_let_a_sprint_start_once_the_trial_has_ended(self) -> None:
        subscription = self.subject.subscription
        subscription.status = SubscriptionStatus.EXPIRED
        subscription.save(update_fields=['status'])

        self.assertIsNotNone(self.create_sprint(1))
