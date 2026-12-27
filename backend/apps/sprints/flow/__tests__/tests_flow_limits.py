"""`FlowLimits`: each stage's limit from the people who count, the server's sandboxes and fixed numbers."""

from __future__ import annotations

from apps.projects.models import ProjectMembership
from apps.sprints.models import FlowSettings, TaskStatus
from apps.sprints.flow.__tests__._flow_case import FlowCase
from apps.sprints.flow.services import FlowLimits


class FlowLimitsTests(FlowCase):
    SANDBOXES = 6

    def limits(self) -> dict[str, int]:
        return {stage: limit.limit for stage, limit in FlowLimits(self.project).all().items()}

    def test_should_give_three_people_on_six_sandboxes_3_3_6_6_6_6(self) -> None:
        self.people(3)

        self.assertEqual(
            self.limits(),
            {
                TaskStatus.PLAN: 3,
                TaskStatus.SPECS: 3,
                TaskStatus.BUILD: 6,
                TaskStatus.REVIEW: 6,
                TaskStatus.TEST: 6,
                TaskStatus.DEPLOY: 6,
            },
        )

    def test_should_keep_build_at_the_sandboxes_when_a_fourth_person_joins(self) -> None:
        self.people(4)

        limits = FlowLimits(self.project).all()

        self.assertEqual((limits[TaskStatus.PLAN].limit, limits[TaskStatus.SPECS].limit), (4, 4))
        self.assertEqual((limits[TaskStatus.BUILD].limit, limits[TaskStatus.BUILD].sandboxes), (6, 6))

    def test_should_leave_out_a_manager_who_only_holds_the_project(self) -> None:
        type(self.project).objects.filter(pk=self.project.pk).update(is_managed=True)
        self.project.refresh_from_db()
        self.people(3)

        self.assertEqual(FlowLimits(self.project).people(), 2)

    def test_should_leave_out_someone_switched_out_of_the_limits_and_never_count_below_one(self) -> None:
        users = self.people(2)
        ProjectMembership.objects.filter(project=self.project, user=users[1]).update(counts_in_limits=False)
        self.assertEqual(FlowLimits(self.project).people(), 1)

        ProjectMembership.objects.filter(project=self.project).update(counts_in_limits=False)
        self.assertEqual(FlowLimits(self.project).people(), 1)

    def test_should_use_a_fixed_number_in_place_of_the_worked_out_one(self) -> None:
        self.people(3)
        FlowSettings.objects.create(project=self.project, test_limit=1)

        limit = FlowLimits(self.project).of(TaskStatus.TEST)

        self.assertEqual((limit.limit, limit.fixed), (1, True))

    def test_should_hold_a_fixed_build_number_to_the_sandboxes(self) -> None:
        FlowSettings.objects.create(project=self.project, build_limit=10)

        limit = FlowLimits(self.project).of(TaskStatus.BUILD)

        self.assertEqual((limit.limit, limit.wanted, limit.sandboxes, limit.fixed), (6, 10, 6, True))

    def test_should_keep_a_fixed_build_number_below_the_sandboxes(self) -> None:
        FlowSettings.objects.create(project=self.project, build_limit=2)

        limit = FlowLimits(self.project).of(TaskStatus.BUILD)

        self.assertEqual((limit.limit, limit.wanted, limit.sandboxes, limit.fixed), (2, 2, None, True))

    def test_should_have_no_limit_for_backlog_done_or_maintain(self) -> None:
        for stage in (TaskStatus.BACKLOG, TaskStatus.DONE, TaskStatus.MAINTAIN):
            self.assertIsNone(FlowLimits(self.project).of(stage))
