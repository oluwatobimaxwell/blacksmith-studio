"""How an environment delivered over a window, worked out once from every deploy in it: for its own overview, and for
production on the project's Delivery tab."""

from __future__ import annotations

from datetime import date, datetime, timedelta

from django.test import TestCase
from django.utils import timezone
from rest_framework.test import APITestCase

from apps.previews.__tests__._factories import seed_starter_project
from apps.projects.services import ProjectDashboardQuery, ProjectDashboardService

from apps.deployments.enums import DeploymentState, EnvironmentKind
from apps.deployments.models import Deployment, Environment
from apps.deployments.services import DeployMetrics, DeploySetups, DeployTargets, EnvironmentLabels
from apps.deployments.__tests__.tests_environments import _online_machine, _targets

START = timezone.make_aware(datetime(2026, 8, 1))
END = timezone.make_aware(datetime(2026, 8, 29))


class MetricsCase(TestCase):
    def setUp(self) -> None:
        self.project = seed_starter_project()
        self.machine = _online_machine(self.project)
        self.setup = DeploySetups().update(self.project, **_targets(self.machine), web_services=[{'service': 'web', 'port': 3000}])
        self.production = Environment.objects.create(
            project=self.project, kind=EnvironmentKind.PRODUCTION, label=EnvironmentLabels.of(self.project, EnvironmentKind.PRODUCTION),
        )

    def _deploy(self, day: int, state: str, minutes: int | None = 2) -> Deployment:
        """Started on `day` of August at noon, finished `minutes` later unless still running."""
        started = timezone.make_aware(datetime(2026, 8, 1, 12)) + timedelta(days=day - 1)
        deployment = Deployment.objects.create(
            machine=self.machine, environment=self.production, name=self.production.label, compose_file='compose.yml', state=state,
        )
        finished = started + timedelta(minutes=minutes) if minutes is not None and state != DeploymentState.RUNNING else None
        Deployment.objects.filter(pk=deployment.pk).update(created_at=started, finished_at=finished)
        return deployment


class DeployMetricsTests(MetricsCase):
    def test_should_count_every_deploy_of_the_window_and_how_they_ended(self) -> None:
        self._deploy(2, DeploymentState.SUCCEEDED, minutes=2)
        self._deploy(5, DeploymentState.FAILED, minutes=1)
        self._deploy(6, DeploymentState.SUCCEEDED, minutes=4)
        self._deploy(7, DeploymentState.RUNNING)
        self._deploy(30, DeploymentState.SUCCEEDED)

        figures = DeployMetrics.of([self.production], START, END)

        self.assertEqual((figures.deploys, figures.finished, figures.failed, figures.failure_rate), (4, 3, 1, 33))
        self.assertEqual((figures.per_week, figures.go_live_median_seconds, figures.go_live_p90_seconds), (1.0, 180, 240))
        self.assertEqual((figures.restore_median_seconds, figures.restores, figures.is_down), (24 * 3600 + 240, 1, False))

    def test_should_say_it_is_down_while_its_newest_ended_deploy_failed(self) -> None:
        self._deploy(2, DeploymentState.SUCCEEDED)
        self._deploy(3, DeploymentState.FAILED)

        figures = DeployMetrics.of([self.production], START, END)

        self.assertEqual((figures.is_down, figures.restores, figures.restore_median_seconds), (True, 0, None))


class DashboardDeploysTests(MetricsCase):
    def _dashboard(self):
        return ProjectDashboardService().build(query=ProjectDashboardQuery(project=self.project, date_from=date(2026, 8, 1), date_to=date(2026, 8, 28)))

    def test_should_give_productions_deploys_by_its_name(self) -> None:
        self._deploy(2, DeploymentState.SUCCEEDED)

        deploys = self._dashboard().deploys

        production = DeployTargets.of(self.setup, EnvironmentKind.PRODUCTION)
        self.assertEqual((deploys.environment, deploys.figures.deploys), (production.name, 1))

    def test_should_have_none_for_a_project_with_no_production(self) -> None:
        DeployTargets.of(self.setup, EnvironmentKind.PRODUCTION).delete()

        self.assertIsNone(self._dashboard().deploys)


class DeployMetricsApiTests(APITestCase):
    def test_should_answer_an_environments_figures_over_the_window_asked(self) -> None:
        project = seed_starter_project()
        setup = DeploySetups().update(project, **_targets(_online_machine(project)), web_services=[{'service': 'web', 'port': 3000}])
        target = DeployTargets.of(setup, EnvironmentKind.STAGING)
        self.client.force_authenticate(project.user)

        answered = self.client.get(f'/api/deployments/{project.pk}/targets/{target.pk}/metrics/?date_from=2026-08-01&date_to=2026-08-28')

        self.assertEqual((answered.status_code, answered.data['deploys'], answered.data['failure_rate']), (200, 0, None))
