"""`FlowCase` — a Flow project on an instance with Flow on: its board, its people and tickets on it."""

from __future__ import annotations

from django.test import TestCase, override_settings

from apps.sprints.services.__tests__._flow_setup import FlowSetup


@override_settings(FLOW_ENABLED=True)
class FlowCase(FlowSetup, TestCase):
    pass
