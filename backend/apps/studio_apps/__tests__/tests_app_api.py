"""Studio's API for apps: tickets and artifacts of the token's project, as far as the app's grant and its person go."""

from __future__ import annotations

from apps.projects.models import DocumentKind, ProjectDocument
from apps.sprints.models import Task, TaskStatus
from apps.sprints.services import TaskService
from apps.sprints.services.__tests__._factories import actor_for, seed_project, seed_sprint
from apps.studio_apps.__tests__._app_api_test_case import AppApiTestCase


class AppApiTests(AppApiTestCase):
    def setUp(self) -> None:
        super().setUp()
        self.ticket = TaskService().create_task(actor=actor_for(self.admin), sprint=self.sprint, title='Plan Q1')

    def test_should_list_the_tickets_of_the_tokens_project_only(self) -> None:
        elsewhere = seed_project(self.member, name='Elsewhere')
        TaskService().create_task(actor=actor_for(self.admin), sprint=seed_sprint(elsewhere), title='Not here')

        response = self._api('get', 'tickets/', self._token())

        self.assertEqual([each['title'] for each in response.data['results']], ['Plan Q1'])
        self.assertEqual(response.data['results'][0]['project'], str(self.project.pk))

    def test_should_list_the_board_and_name_off_board_tickets_by_status(self) -> None:
        Task.objects.filter(pk=self.ticket.pk).update(status=TaskStatus.DRAFT)
        token = self._token()

        listed = self._api('get', 'tickets/', token).data['results']
        drafts = self._api('get', 'tickets/?status=draft', token).data['results']

        self.assertEqual(([each['title'] for each in listed], [each['title'] for each in drafts]), ([], ['Plan Q1']))

    def test_should_read_a_ticket_and_the_sprints(self) -> None:
        token = self._token()

        self.assertEqual(self._api('get', f'tickets/{self.ticket.pk}/', token).data['code'], self.ticket.code)
        self.assertIn(str(self.sprint.pk), [each['id'] for each in self._api('get', 'sprints/', token).data['results']])

    def test_should_read_a_flow_status_as_the_sprint_status_nearest_it(self) -> None:
        token = self._token()
        for status, read in (
            (TaskStatus.DESIGN, TaskStatus.TODO),
            (TaskStatus.BUILD, TaskStatus.IN_PROGRESS),
            (TaskStatus.DEPLOY, TaskStatus.IN_REVIEW),
        ):
            Task.objects.filter(pk=self.ticket.pk).update(status=status)
            with self.subTest(status=status):
                self.assertEqual(self._api('get', f'tickets/{self.ticket.pk}/', token).data['status'], read)

    def test_should_refuse_an_app_a_flow_status(self) -> None:
        self.installation.granted = ['tickets:change']
        self.installation.save(update_fields=['granted'])

        response = self._api('patch', f'tickets/{self.ticket.pk}/', self._token(), {'status': TaskStatus.BUILD})

        self.assertEqual(response.status_code, 400)

    def test_should_refuse_to_change_tickets_without_the_grant(self) -> None:
        response = self._api('patch', f'tickets/{self.ticket.pk}/', self._token(), {'title': 'Renamed'})

        self.assertEqual(response.status_code, 403)
        self.assertIn('was not given "tickets:change"', response.data['detail'])
        self.ticket.refresh_from_db()
        self.assertEqual(self.ticket.title, 'Plan Q1')

    def test_should_change_tickets_once_granted(self) -> None:
        self.installation.granted = ['tickets:change']
        self.installation.save(update_fields=['granted'])
        token = self._token()

        made = self._api('post', 'tickets/', token, {'sprint': str(self.sprint.pk), 'title': 'Ship it'})
        changed = self._api('patch', f'tickets/{self.ticket.pk}/', token, {'title': 'Plan Q2'})

        self.assertEqual(made.status_code, 201, made.content)
        self.assertTrue(made.data['code'].startswith(self.sprint.code))
        self.assertEqual(Task.objects.get(pk=made.data['id']).created_by_user, self.member)
        self.assertEqual(changed.data['title'], 'Plan Q2')

    def test_should_make_a_ticket_only_on_a_sprint_of_its_project(self) -> None:
        self.installation.granted = ['tickets:change']
        self.installation.save(update_fields=['granted'])
        other = seed_sprint(seed_project(self.member, name='Elsewhere'))

        response = self._api('post', 'tickets/', self._token(), {'sprint': str(other.pk), 'title': 'Sneaky'})

        self.assertEqual(response.status_code, 400)

    def test_should_refuse_an_area_the_app_was_not_given(self) -> None:
        self.installation.granted = ['tickets:read']
        self.installation.save(update_fields=['granted'])

        self.assertEqual(self._api('get', 'artifacts/', self._token()).status_code, 403)

    def test_should_make_and_change_artifacts_as_its_person(self) -> None:
        token = self._token()

        made = self._api('post', 'artifacts/', token, {'title': 'Roadmap', 'body': 'Q1: plan.'})
        self.assertEqual(made.status_code, 201, made.content)
        changed = self._api('patch', f'artifacts/{made.data["id"]}/', token, {'title': 'Roadmap 2027'})

        artifact = ProjectDocument.objects.get(pk=made.data['id'])
        self.assertEqual(
            (artifact.kind, artifact.project, artifact.created_by_user), (DocumentKind.OTHER, self.project, self.member)
        )
        self.assertEqual(changed.data['title'], 'Roadmap 2027')
        self.assertEqual(
            [each['id'] for each in self._api('get', 'artifacts/', token).data['results']], [made.data['id']]
        )

    def test_should_list_artifacts_without_their_bodies_and_give_one_with_its_body(self) -> None:
        token = self._token()
        made = self._api('post', 'artifacts/', token, {'title': 'Roadmap', 'body': 'Q1: plan.'})

        [listed] = self._api('get', 'artifacts/', token).data['results']
        one = self._api('get', f'artifacts/{made.data["id"]}/', token).data

        self.assertEqual(('body' in listed, one['body']), (False, 'Q1: plan.'))

    def test_should_only_read_with_a_read_only_token(self) -> None:
        token = self._token(read_only=True)

        self.assertEqual(self._api('get', 'artifacts/', token).status_code, 200)
        refused = self._api('post', 'artifacts/', token, {'title': 'Nope'})
        self.assertEqual(
            (refused.status_code, refused.data['detail']),
            (403, 'This token only reads: ask for one that may change artifacts.'),
        )
