"""What the workspace's plan lets a preview do, read through `PreviewPlan`:
its size, and how many may be live at once. An ended trial has none."""

from __future__ import annotations

from datetime import timedelta
from unittest import mock

from django.test import TestCase, override_settings
from django.utils import timezone

from apps.billing.__tests__.factories import expire_workspace, set_live_preview_limit
from apps.billing.exceptions import QuotaExceeded, WorkspaceExpired
from apps.billing.models import Subscription
from apps.projects.models import Project

from apps.previews.enums import PreviewState
from apps.previews.models import PreviewEnvironment, PreviewRelease
from apps.previews.services import PreviewDeploys, PreviewOverview, PreviewPlan, SourceCommit
from apps.previews.services.environments.preview_plan import LIVE_PREVIEWS_METRIC
from apps.previews.__tests__._factories import PREVIEW_SETTINGS, PreviewedStarters, config, seed_starter_project

HEAD = 'apps.previews.services.releases.preview_deploys.PreviewSource.head'
COMMIT = SourceCommit(sha='a' * 40, branch='main', message='Add the form', author='builder')


@override_settings(**PREVIEW_SETTINGS, BILLING_ENABLED=True, BILLING_MODE='plan')
class PreviewPlanTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.plan = Subscription.objects.get(organization=self.project.organization).plan_slug
        patcher = mock.patch(HEAD, return_value=COMMIT)
        patcher.start()
        self.addCleanup(patcher.stop)

    def live_elsewhere(self) -> None:
        """Another project in the same workspace with a release up."""
        other = Project.objects.create(
            user=self.project.user, organization=self.project.organization, name='Other',
            archetype='startup-senior', specialization='fullstack', setup_path='new',
        )
        environment = PreviewEnvironment.objects.create(project=other, slug='other', state=PreviewState.SLEEPING)
        environment.live_release = PreviewRelease.objects.create(environment=environment, commit_sha='b' * 40, branch='main')
        environment.save(update_fields=['live_release'])

    def test_should_refuse_a_deploy_with_the_402_once_the_trial_has_ended(self) -> None:
        expire_workspace(self.project.organization)

        with self.assertRaises(WorkspaceExpired):
            PreviewDeploys().request(self.project)

    def test_should_refuse_a_deploy_past_the_live_preview_limit(self) -> None:
        set_live_preview_limit(self.plan, 1)
        self.live_elsewhere()

        with self.assertRaises(QuotaExceeded) as refused:
            PreviewDeploys().request(self.project)

        self.assertEqual(refused.exception.result.metric, LIVE_PREVIEWS_METRIC)

    def test_should_let_a_live_preview_redeploy_without_counting_itself(self) -> None:
        set_live_preview_limit(self.plan, 1)
        with self.captureOnCommitCallbacks(execute=False):
            first = PreviewDeploys().request(self.project)
            first.environment.live_release = first
            first.environment.save(update_fields=['live_release'])
            again = PreviewDeploys().request(self.project)

        self.assertNotEqual(again.pk, first.pk)

    def test_should_allow_any_number_when_the_limit_is_unlimited(self) -> None:
        set_live_preview_limit(self.plan, None)
        self.live_elsewhere()

        with self.captureOnCommitCallbacks(execute=False):
            release = PreviewDeploys().request(self.project)

        self.assertIsNotNone(release.pk)

    def test_should_skip_a_push_it_may_not_deploy_without_failing_the_others(self) -> None:
        expire_workspace(self.project.organization)
        PreviewEnvironment.objects.create(project=self.project, slug='shop')

        releases = PreviewDeploys().on_push(
            repo_full_name=self.project.repo_full_name, ref='refs/heads/main', default_branch='main', commit=COMMIT,
        )

        self.assertEqual(releases, [])

    def test_should_say_why_on_the_preview_page(self) -> None:
        expire_workspace(self.project.organization)

        snapshot = PreviewOverview(config()).for_project(self.project, can_see_billing=True)

        self.assertIn("Your trial has ended, so live previews aren't available.", snapshot.reason)
        self.assertEqual((snapshot.blocked_by, snapshot.plan_block), ('plan', 'trial_ended'))

    def test_should_say_every_live_preview_is_in_use(self) -> None:
        set_live_preview_limit(self.plan, 1)
        self.live_elsewhere()

        snapshot = PreviewOverview(config()).for_project(self.project, can_see_billing=True)

        self.assertEqual((snapshot.available, snapshot.blocked_by, snapshot.plan_block), (False, 'plan', 'live_previews'))

    def test_should_tell_someone_without_billing_only_to_ask_their_administrator(self) -> None:
        set_live_preview_limit(self.plan, 1)
        self.live_elsewhere()

        snapshot = PreviewOverview(config()).for_project(self.project)

        self.assertEqual((snapshot.blocked_by, snapshot.plan_block), ('plan', 'restricted'))
        self.assertIn('Ask your workspace administrator', snapshot.reason)
        self.assertNotIn('1', snapshot.reason)

    def test_should_say_when_the_project_itself_cannot_have_one(self) -> None:
        Project.objects.filter(pk=self.project.pk).update(repo_full_name='')
        self.project.refresh_from_db()

        snapshot = PreviewOverview(config()).for_project(self.project, can_see_billing=True)

        self.assertEqual((snapshot.blocked_by, snapshot.plan_block), ('project', ''))

    def test_should_leave_nothing_blocked_when_it_can_deploy(self) -> None:
        snapshot = PreviewOverview(config()).for_project(self.project, can_see_billing=True)

        self.assertEqual((snapshot.available, snapshot.blocked_by, snapshot.plan_block), (True, '', ''))


@override_settings(**PREVIEW_SETTINGS, BILLING_ENABLED=True, BILLING_MODE='plan')
class PreviewPlanReadingTests(PreviewedStarters, TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.subscription = Subscription.objects.get(organization=self.project.organization)

    def test_should_give_the_plans_size_and_idle_time(self) -> None:
        plan = PreviewPlan.for_project(self.project)

        self.assertTrue(plan.allowed)
        self.assertEqual((plan.size.slug, plan.idle_minutes), ('small', 30))

    def test_should_withdraw_previews_from_a_payment_long_overdue(self) -> None:
        self.subscription.status = 'past_due'
        self.subscription.current_period_end = timezone.now() - timedelta(days=10)
        self.subscription.save()

        plan = PreviewPlan.for_project(self.project)

        self.assertFalse(plan.allowed)
        self.assertEqual(plan.reason, "Your payment is overdue, so live previews aren't available. Update your payment method to use it again.")

    def test_should_leave_a_workspace_with_no_plan_to_the_hosts_defaults(self) -> None:
        self.subscription.delete()

        plan = PreviewPlan.for_project(self.project)

        self.assertTrue(plan.allowed)
        self.assertIsNone(plan.size)
        self.assertEqual(plan.idle_minutes, PreviewPlan.IDLE_MINUTES)
