"""On Flow, with two connections: a design review sending a ticket back, and somebody moving the same ticket at that
moment, take the board before the ticket, so one waits for the other and neither is aborted by a deadlock."""

from __future__ import annotations

import threading
import time
from unittest import mock, skipUnless

from django.db import connection, connections
from django.test import TransactionTestCase, override_settings

from apps.sprints.models import DesignReviewResult, TaskStatus
from apps.sprints.services.__tests__._flow_setup import FlowSetup
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.tasks.task_service import TaskService
from apps.sprints.services.tasks.task_stage_router import TaskStageRouter


@skipUnless(connection.vendor == 'postgresql', 'Row locks need Postgres.')
@override_settings(FLOW_ENABLED=True)
class FlowLockOrderTests(FlowSetup, TransactionTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.people(1)

    def run_in_thread(self, work, errors: list) -> threading.Thread:
        def target() -> None:
            try:
                work()
            except Exception as error:  # noqa: BLE001 — reported by the test
                errors.append(error)
            finally:
                connections.close_all()

        thread = threading.Thread(target=target)
        thread.start()
        return thread

    def test_should_let_a_design_review_and_a_move_of_the_same_ticket_both_finish(self) -> None:
        ticket = self.ticket(TaskStatus.DEPLOY)
        reviewing = threading.Event()
        carry_on = threading.Event()
        send_back = TaskStageRouter.back_to_work

        def paused_send_back(router, task):
            reviewing.set()
            carry_on.wait(5)
            send_back(router, task)

        errors: list = []
        with mock.patch.object(TaskStageRouter, 'back_to_work', paused_send_back):
            review = self.run_in_thread(
                lambda: DesignReviewService().review(
                    type(ticket).objects.get(pk=ticket.pk),
                    result=DesignReviewResult.CHANGES_REQUESTED,
                    note='The button is cut off.',
                    user=self.owner,
                ),
                errors,
            )
            self.assertTrue(reviewing.wait(5))
            move = self.run_in_thread(
                lambda: TaskService().set_task_status(
                    actor=self.actor, task=type(ticket).objects.get(pk=ticket.pk), status=TaskStatus.CANCELLED
                ),
                errors,
            )
            time.sleep(0.5)
            carry_on.set()
            review.join(10)
            move.join(10)

        self.assertEqual(errors, [])
        ticket.refresh_from_db()
        self.assertEqual((ticket.status, ticket.design_reviews.count()), (TaskStatus.CANCELLED, 1))
