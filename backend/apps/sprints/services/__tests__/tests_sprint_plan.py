"""A sprint saved whole from the sprint plan: its fields, its tasks in order, and what each waits on."""

from __future__ import annotations

from datetime import date

from rest_framework.exceptions import PermissionDenied

from apps.projects.models import ProjectMembership
from apps.users.models import CustomUser

from apps.sprints.models import Sprint, SprintStatus, Task, TaskPriority, TaskStatus
from apps.sprints.services.exceptions import SprintStudioError
from apps.sprints.services.sprint_studio import PlannedTask
from apps.sprints.services.__tests__._factories import actor_for
from apps.sprints.services.__tests__._studio_case import StudioCase


class FieldsTests(StudioCase):
    def test_should_save_the_name_goal_brief_and_dates(self) -> None:
        sprint = self.save(self.draft(), name='Checkout', goal='Ship checkout', brief='Why and how', end_date=date(2026, 11, 20))

        self.assertEqual(
            (sprint.name, sprint.goal, sprint.brief, sprint.end_date),
            ('Checkout', 'Ship checkout', 'Why and how', date(2026, 11, 20)),
        )

    def test_should_refuse_a_sprint_that_ends_before_it_starts(self) -> None:
        with self.assertRaisesMessage(SprintStudioError, 'The sprint has to end after it starts.'):
            self.save(self.draft(), start_date=date(2026, 11, 16), end_date=date(2026, 11, 2))

    def test_should_refuse_a_member_who_cannot_manage_sprints(self) -> None:
        member = CustomUser.objects.create_user(email='ama@example.com', password='x', first_name='Ama')
        ProjectMembership.objects.create(project=self.project, user=member)

        with self.assertRaisesMessage(PermissionDenied, 'Only people who manage this project can change its sprints.'):
            self.save(self.draft(), actor=actor_for(member))


class TasksTests(StudioCase):
    def test_should_add_tasks_as_drafts_in_the_order_given(self) -> None:
        sprint = self.save(
            self.draft(),
            PlannedTask(key='a', title='Session', priority=TaskPriority.HIGH),
            PlannedTask(key='b', title='Form', description='Email and password'),
        )

        self.assertEqual(self.titles(sprint), ['Session', 'Form'])
        self.assertEqual(set(sprint.tasks.values_list('status', flat=True)), {TaskStatus.DRAFT})
        self.assertEqual(sprint.tasks.get(title='Session').priority, TaskPriority.HIGH)
        self.assertEqual(sprint.tasks.get(title='Form').description, 'Email and password')

    def test_should_edit_reorder_and_drop_tasks_by_id(self) -> None:
        sprint = self.save(self.draft(), PlannedTask(key='a', title='Form'), PlannedTask(key='b', title='Session'))
        form, session = (str(sprint.tasks.get(title=t).pk) for t in ('Form', 'Session'))

        sprint = self.save(sprint, PlannedTask(key=form, id=form, title='Sign-in form'), PlannedTask(key='c', title='Logout'))

        self.assertEqual(self.titles(sprint), ['Sign-in form', 'Logout'])
        self.assertFalse(Task.objects.filter(pk=session).exists())

    def test_should_refuse_a_task_with_no_title(self) -> None:
        with self.assertRaisesMessage(SprintStudioError, 'Every task needs a title.'):
            self.save(self.draft(), PlannedTask(key='a', title='  '))

    def test_should_refuse_a_task_that_is_not_on_the_sprint(self) -> None:
        other = self.save(self.draft(), PlannedTask(key='a', title='Elsewhere')).tasks.get()

        with self.assertRaisesMessage(SprintStudioError, 'A task in the plan is no longer on this sprint.'):
            self.save(self.draft(), PlannedTask(key='a', id=str(other.pk), title='Elsewhere'))

    def test_should_add_ordinary_work_to_a_committed_sprint(self) -> None:
        sprint = self.studio.commit(actor=self.actor, sprint=self.planned())
        kept = str(sprint.tasks.get().pk)

        sprint = self.save(sprint, PlannedTask(key=kept, id=kept, title='Sign-in form'), PlannedTask(key='b', title='Receipts'))

        self.assertEqual(sprint.tasks.get(title='Receipts').status, TaskStatus.TODO)

    def test_should_keep_a_started_task_on_a_committed_sprint(self) -> None:
        sprint = self.studio.commit(actor=self.actor, sprint=self.planned())
        sprint.tasks.update(status=TaskStatus.IN_PROGRESS)

        with self.assertRaisesMessage(SprintStudioError, '"Sign-in form" has been started, so it has to stay on the sprint.'):
            self.save(sprint, PlannedTask(key='b', title='Receipts'))

    def test_should_let_a_manager_change_a_completed_sprint(self) -> None:
        sprint = self.studio.commit(actor=self.actor, sprint=self.planned())
        Sprint.objects.filter(pk=sprint.pk).update(status=SprintStatus.COMPLETED)
        sprint.refresh_from_db()
        kept = str(sprint.tasks.get().pk)

        sprint = self.save(sprint, PlannedTask(key=kept, id=kept, title='Sign-in form'), goal='Changed')

        self.assertEqual(sprint.goal, 'Changed')


class LinksTests(StudioCase):
    def test_should_link_tasks_by_key_including_new_ones(self) -> None:
        sprint = self.save(
            self.draft(),
            PlannedTask(key='a', title='Form'),
            PlannedTask(key='b', title='Session', depends_on=('a',)),
        )

        self.assertEqual(self.links(sprint), {('Form', 'Session')})

    def test_should_remove_the_links_the_plan_leaves_out(self) -> None:
        sprint = self.save(
            self.draft(), PlannedTask(key='a', title='Form'), PlannedTask(key='b', title='Session', depends_on=('a',)),
        )
        form, session = (str(sprint.tasks.get(title=t).pk) for t in ('Form', 'Session'))

        sprint = self.save(sprint, PlannedTask(key=form, id=form, title='Form'), PlannedTask(key=session, id=session, title='Session'))

        self.assertEqual(self.links(sprint), set())

    def test_should_refuse_tasks_that_wait_on_each_other(self) -> None:
        with self.assertRaisesMessage(SprintStudioError, 'Some tasks wait on each other in a circle.'):
            self.save(
                self.draft(),
                PlannedTask(key='a', title='Form', depends_on=('c',)),
                PlannedTask(key='b', title='Session', depends_on=('a',)),
                PlannedTask(key='c', title='Logout', depends_on=('b',)),
            )

    def test_should_refuse_a_task_that_waits_on_itself(self) -> None:
        with self.assertRaisesMessage(SprintStudioError, 'A task cannot wait on itself.'):
            self.save(self.draft(), PlannedTask(key='a', title='Form', depends_on=('a',)))

    def test_should_refuse_a_link_to_a_task_outside_the_plan(self) -> None:
        with self.assertRaisesMessage(SprintStudioError, 'A task waits on one that is not in the plan.'):
            self.save(self.draft(), PlannedTask(key='a', title='Form', depends_on=('z',)))


class SavedAtTests(StudioCase):
    def test_should_move_updated_at_when_only_the_tasks_change(self) -> None:
        sprint = self.save(self.draft())
        before = sprint.updated_at

        sprint = self.save(sprint, PlannedTask(key='a', title='Form'))

        self.assertGreater(sprint.updated_at, before)


class AssigneeTests(StudioCase):
    def setUp(self) -> None:
        super().setUp()
        self.member = CustomUser.objects.create_user(email='ama@example.com', password='x', first_name='Ama')
        ProjectMembership.objects.create(project=self.project, user=self.member)

    def test_should_assign_new_tasks_to_people_on_the_project(self) -> None:
        sprint = self.save(self.draft(), PlannedTask(key='a', title='Form', assignee_user_id=self.member.pk))

        self.assertEqual(sprint.tasks.get().assignee_user_id, self.member.pk)

    def test_should_refuse_someone_who_is_not_on_the_project(self) -> None:
        stranger = CustomUser.objects.create_user(email='zed@example.com', password='x')

        with self.assertRaisesMessage(SprintStudioError, 'A task is assigned to someone who is not on this project.'):
            self.save(self.draft(), PlannedTask(key='a', title='Form', assignee_user_id=stranger.pk))

    def test_should_reassign_a_task_and_keep_its_teammate(self) -> None:
        sprint = self.save(self.draft(), PlannedTask(key='a', title='Form'))
        task = sprint.tasks.get()
        Task.objects.filter(pk=task.pk).update(assignee_agent_slug='tunde')
        kept = str(task.pk)

        sprint = self.save(sprint, PlannedTask(key=kept, id=kept, title='Form', assignee_user_id=self.member.pk))

        task.refresh_from_db()
        self.assertEqual((task.assignee_user_id, task.assignee_agent_slug), (self.member.pk, 'tunde'))


class DomainTests(StudioCase):
    def test_should_save_the_kind_of_work_on_new_and_rewritten_tasks(self) -> None:
        sprint = self.save(self.draft(), PlannedTask(key='a', title='Form', domain='frontend'))
        kept = str(sprint.tasks.get().pk)

        sprint = self.save(sprint, PlannedTask(key=kept, id=kept, title='Form', domain='backend'))

        self.assertEqual(sprint.tasks.get().domain, 'backend')

