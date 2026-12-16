"""The fan-out tasks — feature-flag guard and per-org / per-project
dispatch."""

from __future__ import annotations

from datetime import datetime
from unittest import mock
from zoneinfo import ZoneInfo

from django.test import TestCase, override_settings

from apps.organizations.models import Organization
from apps.projects.models import ProjectStatus, SetupStatus
from apps.sprints.__tests__.factories import make_project, make_user

from apps.standups.tasks.generation_tick import generation_tick
from apps.standups.tasks.plan_org_generation import plan_org_generation

UTC = ZoneInfo('UTC')


@override_settings(STANDUPS_ENABLED=False)
class GenerationTickDisabledTests(TestCase):
    def test_should_no_op_when_pipeline_disabled(self) -> None:
        result = generation_tick()
        self.assertEqual(result, {'skipped': 'disabled'})


@override_settings(STANDUPS_ENABLED=True, STANDUPS_GENERATION_HOUR=2)
class GenerationTickEnabledTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()

    @mock.patch(
        'apps.standups.tasks.generation_tick.timezone.now',
        return_value=datetime(2026, 1, 15, 7, 0, tzinfo=UTC),
    )
    def test_should_dispatch_a_planner_per_due_org(self, _now) -> None:
        Organization.objects.create(
            name='acme', slug='acme', created_by=self.owner,
            timezone='America/New_York',
        )
        with mock.patch(
            'apps.standups.tasks.plan_org_generation.plan_org_generation.delay',
        ) as delay:
            result = generation_tick()
        # The owner's auto-created personal org (UTC) is not at 02:00,
        # so only the explicit NY org is dispatched.
        self.assertEqual(delay.call_count, 1)
        self.assertEqual(result['orgs_dispatched'], 1)


class PlanOrgGenerationTests(TestCase):
    def setUp(self) -> None:
        self.owner = make_user()
        self.project = make_project(self.owner)
        self.project.status = ProjectStatus.ACTIVE
        self.project.setup_status = SetupStatus.COMPLETE
        self.project.save(update_fields=['status', 'setup_status'])

    def test_should_dispatch_a_summary_task_per_active_project(self) -> None:
        org = self.project.organization
        with mock.patch(
            'apps.standups.tasks.summarize_project_day.summarize_project_day.apply_async',
        ) as apply_async:
            result = plan_org_generation(str(org.id))
        self.assertEqual(apply_async.call_count, 1)
        self.assertEqual(result['projects_dispatched'], 1)

    def test_should_return_missing_for_unknown_org(self) -> None:
        result = plan_org_generation('00000000-0000-0000-0000-000000000000')
        self.assertEqual(result, {'status': 'missing_org'})
