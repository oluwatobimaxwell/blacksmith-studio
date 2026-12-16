from django.test import SimpleTestCase


from services.developer.progress.reporter import WorkProgress
from services.developer.progress.stream_end import StreamEnd


def _run(cleaned: list[str]):
    try:
        yield {'kind': 'log', 'line': 'working'}
        yield {'kind': 'done', 'ok': True}
        yield {'kind': 'log', 'line': 'never read'}
    finally:
        cleaned.append('cleaned')


class StreamEndTests(SimpleTestCase):
    def test_should_run_the_cleanup_when_the_reader_stops_early(self) -> None:
        cleaned: list[str] = []
        events = _run(cleaned)

        with StreamEnd.held(events):
            next(events)

        self.assertEqual(cleaned, ['cleaned'])

    def test_should_close_the_run_through_every_layer_that_reads_it(self) -> None:
        cleaned: list[str] = []
        stream = WorkProgress.__new__(WorkProgress)
        stream.step = lambda event: None

        with StreamEnd.held(stream.watching(_run(cleaned))) as events:
            for event in events:
                if event['kind'] == 'done':
                    break

        self.assertEqual(cleaned, ['cleaned'])

    def test_should_leave_a_list_alone(self) -> None:
        with StreamEnd.held([1, 2]) as events:
            self.assertEqual(list(events), [1, 2])
