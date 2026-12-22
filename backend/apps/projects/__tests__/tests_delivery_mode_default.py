"""A new project starts in the instance's delivery mode."""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.projects.models import DeliveryMode
from apps.sprints.services.__tests__._factories import seed_project, seed_user


class DeliveryModeDefaultTests(TestCase):
    @override_settings(PROJECT_DELIVERY_MODE=DeliveryMode.FLOW)
    def test_should_start_a_new_project_on_flow_where_the_instance_says_so(self) -> None:
        self.assertEqual(seed_project(seed_user()).delivery_mode, DeliveryMode.FLOW)

    @override_settings(PROJECT_DELIVERY_MODE=DeliveryMode.SPRINT)
    def test_should_start_it_in_sprints_where_the_instance_says_so(self) -> None:
        self.assertEqual(seed_project(seed_user()).delivery_mode, DeliveryMode.SPRINT)
