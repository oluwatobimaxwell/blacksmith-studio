"""`FlowCase` — a Flow project: its board, its people and tickets on it. A job sent for a move's stage actions runs at
once, as a worker would take it."""

from __future__ import annotations

from unittest import mock

from django.test import TestCase

from apps.sprints.flow.__tests__._flow_setup import FlowSetup
from apps.sprints.flow.lifecycle.actions.flow_action_runner import FlowActionRunner


class FlowCase(FlowSetup, TestCase):
    def setUp(self) -> None:
        super().setUp()
        worker = mock.patch(
            'apps.sprints.tasks.flow_run_actions.delay',
            side_effect=lambda task_id: FlowActionRunner().run_ticket(task_id),
        )
        self.run_actions = worker.start()
        self.addCleanup(worker.stop)
