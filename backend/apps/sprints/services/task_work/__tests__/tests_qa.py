from django.test import TestCase

from services.developer.qa import TestCaseDraft

from apps.sprints.models import QaCase, QaCaseResult, QaCaseSource, TaskRun, TaskRunState, TaskStatus
from apps.sprints.utils.enums import TaskRunKind
from apps.sprints.services.__tests__._factories import actor_for, seed_teammate_task
from apps.sprints.services.exceptions import TaskMutationError
from apps.sprints.services.checks.qa_checklist_service import QaChecklistService


def _draft(title: str, **over) -> TestCaseDraft:
    return TestCaseDraft(title=title, steps='1. Open the form.', expected='It saves.', **over)


class QaChecklistServiceTests(TestCase):
    def setUp(self) -> None:
        self.user, _, self.task = seed_teammate_task()
        self.service = QaChecklistService()
        self.run = TaskRun.objects.create(
            task=self.task, kind=TaskRunKind.TURN, agent_slug='tunde', state=TaskRunState.RUNNING, commit_sha='a' * 40,
        )

    def _passed_round(self) -> None:
        """A round written in the session, with one case the owner has passed."""
        self.service.write_round(self.run, [_draft('Saves the draft')])
        self.service.mark(self.task.qa_cases.get(), result=QaCaseResult.PASSED, user=self.user)

    def _next_round(self) -> int:
        return self.service.write_round(self.run, [_draft('Restores it after a refresh')])

    def test_should_keep_earlier_cases_and_clear_their_results_once_the_code_changed(self) -> None:
        self._passed_round()
        self.run.commit_sha = 'b' * 40
        self.run.save(update_fields=['commit_sha', 'updated_at'])

        added = self._next_round()

        titles = list(self.task.qa_cases.values_list('title', 'result'))
        self.assertEqual(added, 1)
        self.assertEqual(titles, [('Saves the draft', 'untested'), ('Restores it after a refresh', 'untested')])

    def test_should_keep_what_was_tested_when_no_code_changed(self) -> None:
        self._passed_round()

        self._next_round()

        titles = list(self.task.qa_cases.values_list('title', 'result'))
        self.assertEqual(titles, [('Saves the draft', 'passed'), ('Restores it after a refresh', 'untested')])

    def test_should_keep_what_a_case_is_for_and_where_it_came_from(self) -> None:
        self.service.write_round(self.run, [_draft(
            'Resume still opens the draft', kind='regression', where='/dashboard',
            why='useIntakeForm changed; the Resume card uses it.', grounds=('src/hooks/use-intake-form.ts',),
        )])

        case = self.task.qa_cases.get()
        self.assertEqual((case.kind, case.where), ('regression', '/dashboard'))
        self.assertEqual(case.grounds, ['src/hooks/use-intake-form.ts'])

    def test_should_add_a_persons_own_case_after_the_rest(self) -> None:
        self.service.write_round(self.run, [_draft('Saves the draft')])

        case = self.service.add(self.task, title='Works on a phone')

        self.assertEqual((case.source, case.position), (QaCaseSource.PERSON, 1))

    def test_should_need_a_note_to_fail_a_case(self) -> None:
        case = self.service.add(self.task, title='Works on a phone')

        with self.assertRaises(TaskMutationError):
            self.service.mark(case, result=QaCaseResult.FAILED, user=self.user)

    def test_should_remember_who_marked_it_and_why_it_failed(self) -> None:
        case = self.service.add(self.task, title='Works on a phone')

        self.service.mark(case, result=QaCaseResult.FAILED, note='The button is off screen.', user=self.user)

        case.refresh_from_db()
        self.assertEqual((case.note, case.marked_by), ('The button is off screen.', self.user))
        self.assertEqual(self.service.progress(self.task).failed, 1)

    def test_should_remember_who_added_a_case(self) -> None:
        case = self.service.add(self.task, title='Works on a phone', user=self.user)

        self.assertEqual(case.added_by, self.user)

    def test_should_keep_every_mark_newest_first(self) -> None:
        case = self.service.add(self.task, title='Works on a phone')

        self.service.mark(case, result=QaCaseResult.FAILED, note='The button is off screen.', user=self.user)
        self.service.mark(case, result=QaCaseResult.PASSED, user=self.user)

        marks = list(case.marks.values_list('result', 'note', 'marked_by'))
        self.assertEqual(marks, [('passed', '', self.user.pk), ('failed', 'The button is off screen.', self.user.pk)])

    def test_should_say_who_reset_a_case_to_untested(self) -> None:
        case = self.service.add(self.task, title='Works on a phone')
        self.service.mark(case, result=QaCaseResult.PASSED, user=self.user)

        self.service.mark(case, result=QaCaseResult.UNTESTED, user=self.user)

        latest = case.marks.first()
        case.refresh_from_db()
        self.assertEqual((latest.result, latest.marked_by), ('untested', self.user))
        self.assertEqual((case.result, case.marked_by), ('untested', None))

    def test_should_refuse_changes_once_the_ticket_is_closed(self) -> None:
        case = self.service.add(self.task, title='Works on a phone')
        self.task.status = TaskStatus.DONE
        self.task.save(update_fields=['status'])

        with self.assertRaisesMessage(TaskMutationError, 'This work is closed'):
            self.service.mark(case, result=QaCaseResult.PASSED, user=self.user)
        with self.assertRaisesMessage(TaskMutationError, 'This work is closed'):
            self.service.add(self.task, title='One more')

    def test_should_keep_the_history_when_a_new_round_clears_the_results(self) -> None:
        self._passed_round()
        self.run.commit_sha = 'b' * 40
        self.run.save(update_fields=['commit_sha', 'updated_at'])

        self._next_round()

        latest, earlier = self.task.qa_cases.get(title='Saves the draft').marks.all()
        self.assertEqual((latest.result, latest.marked_by, latest.cleared_by is not None), ('untested', None, True))
        self.assertEqual((earlier.result, earlier.marked_by), ('passed', self.user))


class QaDoneGateTests(TestCase):
    """Done is guarded however the ticket gets there."""

    def test_should_refuse_to_move_the_ticket_to_done_with_cases_left(self) -> None:
        from apps.sprints.services.tasks.task_service import TaskService

        user, project, task = seed_teammate_task()
        project.qa_enabled = True
        project.save()
        QaChecklistService().add(task, title='Saves the draft')

        with self.assertRaisesMessage(TaskMutationError, 'Test 1 more case'):
            TaskService().set_task_status(actor=actor_for(user), task=task, status=TaskStatus.DONE)

    def test_should_refuse_done_with_cases_left_even_when_qa_is_off(self) -> None:
        """A person's own cases on a ticket nobody set QA up for still stand in the way."""
        from apps.sprints.services.tasks.task_service import TaskService

        user, project, task = seed_teammate_task()
        project.qa_enabled = False
        project.save()
        QaChecklistService().add(task, title='Saves the draft', user=user)

        with self.assertRaisesMessage(TaskMutationError, 'Test 1 more case'):
            TaskService().set_task_status(actor=actor_for(user), task=task, status=TaskStatus.DONE)


    def test_should_refuse_done_with_qa_on_and_no_test_cases_at_all(self) -> None:
        from apps.sprints.services.tasks.task_service import TaskService

        user, project, task = seed_teammate_task()
        project.qa_enabled = True
        project.save()

        with self.assertRaisesMessage(TaskMutationError, 'Write at least one test case'):
            TaskService().set_task_status(actor=actor_for(user), task=task, status=TaskStatus.DONE)

    def test_should_let_a_ticket_a_person_worked_close_with_qa_on_and_no_cases(self) -> None:
        from apps.sprints.services.tasks.task_service import TaskService

        user, project, task = seed_teammate_task()
        project.qa_enabled = True
        project.save()
        type(task).objects.filter(pk=task.pk).update(assignee_agent_slug='')
        task.refresh_from_db()

        self.assertEqual(QaChecklistService().refusal_to_accept(task), '')

class KnownCasesTests(TestCase):
    """A later round starts from the cases already written, whole."""

    def setUp(self) -> None:
        self.user, self.project, self.task = seed_teammate_task()

    def test_should_write_a_case_out_whole_with_how_it_went(self) -> None:
        case = QaCase.objects.create(
            task=self.task, title='Saves the draft', kind='ticket', where='/intake', steps='1. Type.\n2. Save.',
            expected='It is saved.', result=QaCaseResult.FAILED, note='Nothing saved.',
        )

        self.assertEqual(QaChecklistService.as_known(case), '\n'.join([
            '- [ticket] Saves the draft',
            '  Where: /intake',
            '  Steps: 1. Type. 2. Save.',
            '  Expected: It is saved.',
            '  Last run: failed: "Nothing saved."',
        ]))
