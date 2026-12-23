"""`FlowCase` — a Flow project: its board, its people and tickets on it."""

from __future__ import annotations

from django.test import TestCase

from apps.sprints.flow.__tests__._flow_setup import FlowSetup


class FlowCase(FlowSetup, TestCase):
    pass
