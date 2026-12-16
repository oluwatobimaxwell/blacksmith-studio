"""Embedding signal tests — the fan-out must be best-effort.

Broker errors (Redis down, kombu connection refused, etc.) must not
propagate up and crash the save that fired the signal — embedding is
a backfillable side-effect, not part of the write's correctness
contract.
"""

from __future__ import annotations

from unittest.mock import patch

from django.test import SimpleTestCase

from apps.ai.signals.embedding import _enqueue_for


class _FakeInstance:
    pk = 'fake-pk'


# `apps.ai.tasks.refresh_embedding` is both a module (the file) and a
# re-exported task object inside `apps.ai.tasks/__init__.py`. The task
# function itself lives at `<module>.refresh_embedding`.
TASK_DOT_DELAY = 'apps.ai.tasks.refresh_embedding.refresh_embedding.delay'


class EnqueueForTests(SimpleTestCase):
    def test_swallows_broker_failure(self) -> None:
        with patch(
            TASK_DOT_DELAY, side_effect=RuntimeError('broker down'),
        ), patch(
            'apps.ai.signals.embedding.ContentType.objects.get_for_model',
            return_value=type('Ct', (), {'pk': 1})(),
        ):
            try:
                _enqueue_for(_FakeInstance())
            except Exception as exc:
                self.fail(f'expected silent swallow, got {exc!r}')

    def test_enqueues_when_broker_is_up(self) -> None:
        with patch(TASK_DOT_DELAY) as delay, patch(
            'apps.ai.signals.embedding.ContentType.objects.get_for_model',
            return_value=type('Ct', (), {'pk': 7})(),
        ):
            _enqueue_for(_FakeInstance())
        delay.assert_called_once_with(7, 'fake-pk')
