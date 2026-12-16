"""`GET /tasks/mine/` and the `mine` message: the caller's open tickets."""

from __future__ import annotations

from datetime import date
from unittest.mock import patch

from rest_framework.test import APIClient, APITestCase

from apps.sprints.models import Sprint, SprintStatus, TaskStatus
from apps.sprints.services.live import MyTasksLive
from apps.sprints.__tests__.factories import make_project, make_sprint, make_task, make_user


class MyTasksViewTests(APITestCase):
    def setUp(self) -> None:
        self.me = make_user()
        self.other = make_user('other@example.com', first_name='Ada')
        self.project = make_project(self.me)
        self.sprint = make_sprint(self.project)
        self.client: APIClient
        self.client.force_authenticate(user=self.me)

    def _mine(self, query: str = ''):
        return self.client.get(f'/api/tasks/mine/?project_id={self.project.id}{query}')

    def _ids(self, query: str = '') -> list[str]:
        return [row['id'] for row in self._mine(query).json()['results']]

    def test_should_list_my_open_tickets_most_urgent_first(self) -> None:
        todo = make_task(self.sprint, title='Queued', status=TaskStatus.TODO, assignee_user=self.me)
        blocked = make_task(self.sprint, title='Stuck', status=TaskStatus.BLOCKED, assignee_user=self.me)
        moving = make_task(self.sprint, title='Moving', status=TaskStatus.IN_PROGRESS, assignee_user=self.me)
        review = make_task(self.sprint, title='Read', status=TaskStatus.IN_REVIEW, assignee_user=self.me)
        walk = make_task(self.sprint, title='Talk', status=TaskStatus.WALKTHROUGH, assignee_user=self.me)

        r = self._mine()

        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.json()['count'], 5)
        self.assertEqual(
            [row['id'] for row in r.json()['results']],
            [str(t.id) for t in (walk, moving, review, blocked, todo)],
        )

    def test_should_leave_out_unready_and_dropped_tickets(self) -> None:
        for status in (TaskStatus.DRAFT, TaskStatus.CANCELLED):
            make_task(self.sprint, status=status, assignee_user=self.me)

        self.assertEqual(self._mine().json()['results'], [])

    def test_should_list_done_work_after_open_work_newest_first(self) -> None:
        from datetime import datetime, timezone

        older = make_task(self.sprint, status=TaskStatus.DONE, assignee_user=self.me)
        newer = make_task(self.sprint, status=TaskStatus.DONE, assignee_user=self.me)
        older.completed_at = datetime(2026, 5, 2, tzinfo=timezone.utc)
        newer.completed_at = datetime(2026, 5, 9, tzinfo=timezone.utc)
        older.save(update_fields=['completed_at'])
        newer.save(update_fields=['completed_at'])
        open_one = make_task(self.sprint, status=TaskStatus.TODO, assignee_user=self.me)

        self.assertEqual(self._ids(), [str(open_one.id), str(newer.id), str(older.id)])
        self.assertEqual(self._ids('&state=open'), [str(open_one.id)])
        self.assertEqual(self._ids('&state=done'), [str(newer.id), str(older.id)])

    def test_should_leave_out_other_peoples_and_agents_tickets(self) -> None:
        make_task(self.sprint, assignee_user=self.other)
        make_task(self.sprint, assignee_agent_slug='tunde')

        self.assertEqual(self._mine().json()['results'], [])

    def test_should_read_only_the_sprint_in_progress_when_asked(self) -> None:
        planned = Sprint.objects.create(
            project=self.project, number=2, code='NXT', name='Next',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 5, 16), end_date=date(2026, 5, 30),
        )
        later = make_task(planned, status=TaskStatus.TODO, assignee_user=self.me)
        now = make_task(self.sprint, status=TaskStatus.TODO, assignee_user=self.me)

        self.assertEqual(set(self._ids()), {str(later.id), str(now.id)})
        self.assertEqual(self._ids('&sprint=current'), [str(now.id)])

    def test_should_come_a_page_at_a_time(self) -> None:
        for _ in range(3):
            make_task(self.sprint, status=TaskStatus.TODO, assignee_user=self.me)

        r = self.client.get(f'/api/tasks/mine/?project_id={self.project.id}&page_size=2')

        self.assertEqual((r.json()['count'], len(r.json()['results'])), (3, 2))
        self.assertIsNotNone(r.json()['next'])

    def test_should_narrow_to_one_sprint_and_one_status(self) -> None:
        planned = Sprint.objects.create(
            project=self.project, number=2, code='NXT', name='Next',
            status=SprintStatus.PLANNED,
            start_date=date(2026, 5, 16), end_date=date(2026, 5, 30),
        )
        later = make_task(planned, status=TaskStatus.TODO, assignee_user=self.me)
        blocked = make_task(self.sprint, status=TaskStatus.BLOCKED, assignee_user=self.me)
        make_task(self.sprint, status=TaskStatus.TODO, assignee_user=self.me)

        self.assertEqual(self._ids(f'&sprint_id={planned.id}'), [str(later.id)])
        self.assertEqual(self._ids('&status=blocked'), [str(blocked.id)])
        self.assertEqual(self._mine('&status=draft').status_code, 400)

    def test_should_ask_which_project(self) -> None:
        self.assertEqual(self.client.get('/api/tasks/mine/').status_code, 400)
        self.assertEqual(self.client.get('/api/tasks/mine/?project_id=nope').status_code, 400)

    def test_should_refuse_a_state_it_does_not_know(self) -> None:
        self.assertEqual(self._mine('&state=someday').status_code, 400)

    def test_should_not_reach_a_project_i_am_not_on(self) -> None:
        theirs = make_project(self.other)

        r = self.client.get(f'/api/tasks/mine/?project_id={theirs.id}')

        self.assertEqual(r.status_code, 404)


class MyTasksLiveTests(APITestCase):
    def test_should_send_each_member_their_own_list(self) -> None:
        me = make_user()
        project = make_project(me)
        sprint = make_sprint(project)
        task = make_task(sprint, assignee_user=me)

        with patch('apps.realtime_v2.RealtimeBus.task_live.publish_to_user') as send:
            MyTasksLive().publish(project.id)

        send.assert_called_once()
        user_id, action = send.call_args.args
        self.assertEqual((str(user_id), action), (str(me.pk), 'mine'))
        self.assertEqual(send.call_args.kwargs['project_id'], str(project.id))
        self.assertEqual(send.call_args.kwargs['count'], 1)
        self.assertEqual([row['id'] for row in send.call_args.kwargs['tasks']], [str(task.id)])
