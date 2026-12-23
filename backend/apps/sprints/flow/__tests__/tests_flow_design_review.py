"""On Flow a ticket that changes how things look is reviewed in Deploy, whatever the sprint switch for design review
says. Other tickets, and a sprint project with the switch off, are not."""

from __future__ import annotations

from apps.projects.models import DeliveryMode
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.models import TaskDomain, TaskStatus
from apps.sprints.services.checks.design_review_service import DesignReviewService
from apps.sprints.services.tasks.stage_routes.stage_route import StageRoute


class FlowDesignReviewTests(FlowCase):
    def setUp(self) -> None:
        super().setUp()
        self.project.design_review_enabled = False
        self.project.save(update_fields=['design_review_enabled'])

    def test_should_review_a_ui_ticket_in_deploy_though_the_switch_is_off(self) -> None:
        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)

        self.assertTrue(DesignReviewService.applies(screen))
        self.assertTrue(StageRoute.design_left(screen))

    def test_should_not_review_a_ticket_that_changes_nothing_people_see(self) -> None:
        self.assertFalse(DesignReviewService.applies(self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.BACKEND)))

    def test_should_follow_what_somebody_set_on_the_ticket(self) -> None:
        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND, needs_design_review=False)

        self.assertFalse(DesignReviewService.applies(screen))

    def test_should_keep_to_the_switch_on_a_sprint_project(self) -> None:
        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)
        self.project.delivery_mode = DeliveryMode.SPRINT
        self.project.save(update_fields=['delivery_mode'])
        screen.refresh_from_db()

        self.assertFalse(DesignReviewService.applies(screen))


class FlowApproveAfterDesignReviewTests(FlowCase):
    def test_should_refuse_to_merge_or_close_a_ticket_whose_design_is_not_reviewed(self) -> None:
        from apps.sprints.flow.services import FlowEntry
        from apps.sprints.services import TaskService
        from apps.sprints.services.exceptions import TaskMutationError

        screen = self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.FRONTEND)

        self.assertEqual(FlowEntry.refusal_to_merge(screen), FlowEntry.DESIGN_OPEN)
        with self.assertRaisesMessage(TaskMutationError, FlowEntry.DESIGN_OPEN):
            TaskService().set_task_status(
                actor=self.actor, task=screen, status=TaskStatus.DONE, completion_note='Shipped by hand.'
            )

    def test_should_let_a_ticket_that_needs_no_design_review_be_approved(self) -> None:
        from apps.sprints.flow.services import FlowEntry

        self.assertEqual(FlowEntry.refusal_to_merge(self.ticket(TaskStatus.DEPLOY, domain=TaskDomain.BACKEND)), '')
