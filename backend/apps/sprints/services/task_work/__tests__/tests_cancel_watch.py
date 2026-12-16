from django.test import TestCase

from apps.sprints.models import TaskRun, TaskRunState
from apps.sprints.services.__tests__._factories import seed_teammate_task
from apps.sprints.services.task_work.cancel_watch import CancelWatch


class CancelWatchTests(TestCase):
    def setUp(self) -> None:
        _, _, task = seed_teammate_task()
        self.run = TaskRun.objects.create(task=task, agent_slug='tunde', state=TaskRunState.RUNNING)
        self.closed = False

    def _events(self):
        try:
            for n in range(5):
                if n == 2:
                    TaskRun.objects.filter(pk=self.run.pk).update(state=TaskRunState.CANCELLED)
                yield {'kind': 'tool', 'n': n}
        finally:
            self.closed = True

    def test_should_end_the_stream_once_the_run_is_stopped(self) -> None:
        """Hanging up is what stops an agent on the shared sidecar."""
        ticks = iter(range(0, 1000, 10))
        seen = list(CancelWatch(self.run, clock=lambda: next(ticks)).watching(self._events()))

        self.assertEqual([event['n'] for event in seen], [0, 1, 2])
        self.assertTrue(self.closed)

    def test_should_pass_a_run_nobody_stopped_through_whole(self) -> None:
        def events():
            yield from ({'kind': 'tool', 'n': n} for n in range(3))

        self.assertEqual(len(list(CancelWatch(self.run).watching(events()))), 3)
