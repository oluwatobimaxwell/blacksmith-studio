from rest_framework.test import APITestCase

from apps.sprints.models import QaCaseResult, Task
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService


class TaskQaApiTests(APITestCase):
    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.client.force_authenticate(self.user)
        self.url = f'/api/tasks/{self.task.pk}/qa/'

    def test_should_list_the_cases_and_how_many_are_left(self) -> None:
        QaChecklistService().add(self.task, title='Saves the draft')

        response = self.client.get(self.url)

        self.assertEqual(response.status_code, 200)
        self.assertEqual((response.data['total'], response.data['left']), (1, 1))
        self.assertEqual(response.data['cases'][0]['title'], 'Saves the draft')

    def test_should_let_a_person_add_a_case_and_say_who(self) -> None:
        response = self.client.post(f'{self.url}cases/', {'title': 'Works on a phone'}, format='json')

        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['source'], 'person')
        self.assertEqual(response.data['added_by']['id'], self.user.pk)

    def test_should_say_who_marked_it_and_keep_the_history(self) -> None:
        case = QaChecklistService().add(self.task, title='Saves the draft')
        mark = f'{self.url}cases/{case.pk}/mark/'
        self.client.post(mark, {'result': 'failed', 'note': 'Nothing saved.'}, format='json')

        response = self.client.post(mark, {'result': 'passed'}, format='json')

        self.assertEqual(response.data['marked_by']['id'], self.user.pk)
        self.assertEqual(
            [(each['result'], each['marked_by']['id'], each['cleared_by_round']) for each in response.data['marks']],
            [('passed', self.user.pk, False), ('failed', self.user.pk, False)],
        )

    def test_should_mark_a_case_passed(self) -> None:
        case = QaChecklistService().add(self.task, title='Saves the draft')

        response = self.client.post(f'{self.url}cases/{case.pk}/mark/', {'result': 'passed'}, format='json')

        case.refresh_from_db()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(case.result, QaCaseResult.PASSED)

    def test_should_refuse_a_failure_with_no_note(self) -> None:
        case = QaChecklistService().add(self.task, title='Saves the draft')

        response = self.client.post(f'{self.url}cases/{case.pk}/mark/', {'result': 'failed'}, format='json')

        self.assertEqual(response.status_code, 400)

    def test_should_say_whether_cases_can_be_marked(self) -> None:
        self.assertTrue(self.client.get(self.url).data['can_mark'])

        self.task.status = 'done'
        self.task.save(update_fields=['status'])

        self.assertFalse(self.client.get(self.url).data['can_mark'])

    def test_should_give_a_case_with_the_ones_either_side_of_it(self) -> None:
        service = QaChecklistService()
        first = service.add(self.task, title='Saves the draft')
        regression = service.add(self.task, title='Resume still opens')
        regression.kind = 'regression'
        regression.save(update_fields=['kind'])
        last = service.add(self.task, title='Works on a phone')

        response = self.client.get(f'{self.url}cases/{last.pk}/')

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['previous'], {'id': first.pk, 'title': 'Saves the draft'})
        self.assertEqual(response.data['next'], {'id': regression.pk, 'title': 'Resume still opens'})
        self.assertEqual((response.data['position'], response.data['total']), (2, 3))
        self.assertTrue(response.data['can_mark'])

    def test_should_give_no_neighbour_past_either_end(self) -> None:
        only = QaChecklistService().add(self.task, title='Saves the draft')

        response = self.client.get(f'{self.url}cases/{only.pk}/')

        self.assertEqual((response.data['previous'], response.data['next']), (None, None))

    def test_should_not_find_a_case_from_another_ticket(self) -> None:
        other = Task.objects.create(sprint=self.task.sprint, title='Another ticket')
        case = QaChecklistService().add(other, title='Elsewhere')

        response = self.client.post(f'{self.url}cases/{case.pk}/mark/', {'result': 'passed'}, format='json')

        self.assertEqual(response.status_code, 404)


class QaLiveTests(APITestCase):
    """Every tab showing the checklist hears that it changed."""

    def setUp(self) -> None:
        _, _, self.task = seed_teammate_task()

    def _announced(self, change) -> list:
        from unittest import mock

        with mock.patch('apps.realtime_v2.RealtimeBus.task_live') as topic, \
                self.captureOnCommitCallbacks(execute=True):
            change()
        return [call.args[1] for call in topic.publish.call_args_list]

    def test_should_announce_a_case_added_and_marked(self) -> None:
        service = QaChecklistService()
        case = service.add(self.task, title='Saves the draft')

        self.assertEqual(self._announced(lambda: service.add(self.task, title='Loads it again')), ['qa'])
        self.assertEqual(self._announced(lambda: service.mark(case, result=QaCaseResult.PASSED)), ['qa'])
