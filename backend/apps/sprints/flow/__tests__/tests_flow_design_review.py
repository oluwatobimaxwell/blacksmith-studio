"""A Flow ticket has no design review step, whatever the sprint switch says: its test, against the spec, judges what
it needs. A sprint project keeps to its switch."""

from __future__ import annotations

from apps.projects.models import DeliveryMode
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowEntry
from apps.sprints.models import TaskDomain, TaskStatus
from apps.sprints.services.checks.design_review_service import DesignReviewService


class FlowDesignReviewTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.project.design_review_enabled = True
        self.project.save(update_fields=['design_review_enabled'])

    def test_should_ask_no_design_review_of_a_flow_ticket_and_let_it_be_approved(self) -> None:
        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)

        self.assertFalse(DesignReviewService.applies(screen))
        self.assertEqual(FlowEntry.refusal_to_merge(screen), '')

    def test_should_keep_to_the_switch_on_a_sprint_project(self) -> None:
        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        screen.refresh_from_db()

        self.assertTrue(DesignReviewService.applies(screen))

    def test_should_send_a_deploy_ticket_back_to_design_review_when_the_project_returns_to_sprints(self) -> None:
        from apps.sprints.flow.services.switch.sprint_status_of import SprintStatusOf

        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)
        waived = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND, needs_design_review=False)

        self.assertEqual(SprintStatusOf().of(screen), TaskStatus.DESIGN_REVIEW)
        self.assertEqual(SprintStatusOf().of(waived), TaskStatus.IN_REVIEW)
