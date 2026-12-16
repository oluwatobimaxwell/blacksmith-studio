"""Every Claude Code run lands on somebody's bill.

The sidecar is the only thing in the system that can see what a run
consumed — it ran the agent, and every tool turn inside it is already
summed there. If the client drops that, the spend is invisible and
uncharged, which is the state this exists to prevent.
"""

from __future__ import annotations

from unittest import mock

from django.test import SimpleTestCase

from services.developer.claude_code.client import ClaudeCode

#: One run, two models — the shape every real run has: the main model
#: reads the change, a cheaper one answers subagent calls.
USAGE = [
    {
        'model': 'deepseek-v4-pro',
        'input_tokens': 120_000, 'output_tokens': 4_000,
        'cached_input_tokens': 900_000,
        'cache_creation_input_tokens': 12_000,
    },
    {
        'model': 'deepseek-v4-flash',
        'input_tokens': 8_000, 'output_tokens': 900,
        'cached_input_tokens': 0, 'cache_creation_input_tokens': 0,
    },
]


def _transport(**over):
    payload = {
        'ok': True, 'text': 'done', 'structured': {'n': 1},
        'usage': [dict(e) for e in USAGE],
    }
    payload.update(over)
    transport = mock.Mock()
    transport.run.return_value = payload
    # The real wire carries the bill twice: the CLI's own `result`
    # event, then the sidecar's terminal `done` line with the same
    # usage. The fake used to omit `result`, which is how settling on
    # both — every watched run billed twice — passed the suite.
    transport.stream.return_value = iter([
        {'kind': 'tool', 'name': 'Read'},
        {'kind': 'result', **payload},
        {'kind': 'done', **payload},
    ])
    return transport


class RecordingTests(SimpleTestCase):
    def setUp(self) -> None:
        self.ledger = mock.Mock()
        self.meter = mock.Mock()
        self.ledger.return_value.record.return_value = mock.Mock(
            credits_charged=57, input_tokens=120_000,
            output_tokens=4_000, model='claude-opus-4-6',
        )
        for target, double in (
            ('apps.ai.framework.models.usage.TokenLedger', self.ledger),
            ('apps.billing.services.AICreditMeterService', self.meter),
        ):
            patcher = mock.patch(target, double)
            patcher.start()
            self.addCleanup(patcher.stop)

    def _scope(self):
        return mock.Mock(user=None, project=mock.Mock())

    def test_should_record_each_model_against_its_own_tokens(
        self,
    ) -> None:
        """A run is not one model. Billing the whole of it against one
        name charges every token at that model's rate, and which name
        is picked decides the direction of the error — a subagent
        model first in the map undercharges the main pass."""
        scope = self._scope()

        ClaudeCode(_transport()).ask_json(
            cwd='/workspace/p', prompt='p', schema={},
            usage_scope=scope, usage_kind='code_review',
        )

        calls = {
            kwargs['model']: kwargs
            for _, kwargs in self.ledger.return_value.record.call_args_list
        }
        self.assertEqual(
            set(calls), {'deepseek-v4-pro', 'deepseek-v4-flash'},
        )

        main = calls['deepseek-v4-pro']
        self.assertEqual(main['scope'], scope)
        self.assertEqual(main['kind'], 'code_review')
        self.assertEqual(main['input_tokens'], 120_000)
        self.assertEqual(main['output_tokens'], 4_000)
        self.assertEqual(main['cached_input_tokens'], 900_000)
        self.assertEqual(main['cache_creation_input_tokens'], 12_000)

        self.assertEqual(calls['deepseek-v4-flash']['input_tokens'], 8_000)

    def test_should_charge_once_per_model(self) -> None:
        ClaudeCode(_transport()).ask(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        )

        self.assertEqual(
            self.meter.return_value.charge_with_spillover.call_count, 2,
        )

    def test_should_charge_what_the_row_says(self) -> None:
        ClaudeCode(_transport(usage=[dict(USAGE[0])])).ask(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        )

        self.meter.return_value.charge_with_spillover.assert_called_once()
        (_, credits), kwargs = (
            self.meter.return_value.charge_with_spillover.call_args
        )
        self.assertEqual(credits, 57)
        self.assertIsNotNone(kwargs['project'])

    def test_should_bill_a_watched_run_exactly_once(self) -> None:
        """The wire says the bill twice — the `result` event and the
        `done` line carry the same usage — and settling on both billed
        every watched run double. One settlement per model, however
        many events repeat it."""
        events = list(ClaudeCode(_transport()).watch(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        ))

        self.assertEqual(len(events), 3)
        self.assertEqual(self.ledger.return_value.record.call_count, 2)

    def test_should_settle_from_the_result_when_the_stream_dies(
        self,
    ) -> None:
        """A stream that drops between `result` and `done` still cost
        real money, and the held `result` is the only record left."""
        transport = _transport()
        transport.stream.return_value = iter([
            {'kind': 'result', 'text': 'a', 'usage': [dict(USAGE[0])]},
        ])

        list(ClaudeCode(transport).watch(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        ))

        self.assertEqual(self.ledger.return_value.record.call_count, 1)

    def test_should_bill_a_find_like_any_other_run(self) -> None:
        """`find` forwards the scope to `ask`. It used to accept no
        scope at all, so every codebase question died on a TypeError
        before the sidecar was ever reached."""
        ClaudeCode(_transport()).find(
            cwd='/workspace/p', what='x',
            usage_scope=self._scope(), usage_kind='codebase_question',
        )

        calls = self.ledger.return_value.record.call_args_list
        self.assertEqual(len(calls), 2)
        self.assertEqual(calls[0].kwargs['kind'], 'codebase_question')

    def test_should_bill_a_watched_find_like_any_other_run(self) -> None:
        list(ClaudeCode(_transport()).watch_find(
            cwd='/workspace/p', what='x',
            usage_scope=self._scope(), usage_kind='codebase_question',
        ))

        self.assertEqual(self.ledger.return_value.record.call_count, 2)

    def test_should_not_bill_a_run_nobody_asked_to_pay_for(self) -> None:
        ClaudeCode(_transport()).ask(cwd='/workspace/p', prompt='p')

        self.ledger.return_value.record.assert_not_called()
        self.meter.return_value.charge_with_spillover.assert_not_called()

    def test_should_say_so_loudly_when_a_run_reports_nothing(self) -> None:
        """An older sidecar. Silent here is spend nobody can see."""
        with self.assertLogs(
            'services.developer.claude_code.client', level='WARNING',
        ) as logs:
            ClaudeCode(_transport(usage=[])).ask(
                cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
            )

        self.assertIn('not billed', ''.join(logs.output))
        self.ledger.return_value.record.assert_not_called()

    def test_should_report_a_run_that_named_no_model(self) -> None:
        """Usage without a model is a broken contract, not a pricing
        gap — the tokens are real and nothing can rate them. It read
        the SDK's field under the wrong name for a while, and every
        review was metered and none was charged."""
        with self.assertLogs(
            'apps.ai.framework.models.agent_usage', level='ERROR',
        ) as logs:
            ClaudeCode(_transport(usage=[{'input_tokens': 1}])).ask(
                cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
            )

        self.assertIn('no model', ''.join(logs.output))

    def test_should_not_charge_a_model_it_cannot_price(self) -> None:
        """The row keeps the tokens and the measured cost; there is
        just no rate to bill at, and inventing one is worse."""
        self.ledger.return_value.record.return_value = mock.Mock(
            credits_charged=None, input_tokens=1, output_tokens=1,
            model='something-unregistered',
        )

        ClaudeCode(_transport()).ask(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        )

        self.meter.return_value.charge_with_spillover.assert_not_called()

    def test_should_answer_even_when_the_ledger_will_not_write(
        self,
    ) -> None:
        """The run already happened and the answer is in hand."""
        self.ledger.return_value.record.side_effect = RuntimeError('db')

        answer = ClaudeCode(_transport()).ask(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        )

        self.assertEqual(answer, 'done')

    def test_should_answer_even_when_the_charge_fails(self) -> None:
        self.meter.return_value.charge_with_spillover.side_effect = (
            RuntimeError('wallet')
        )

        answer = ClaudeCode(_transport()).ask(
            cwd='/workspace/p', prompt='p', usage_scope=self._scope(),
        )

        self.assertEqual(answer, 'done')


class CutShortTests(SimpleTestCase):
    """A run stopped before its result is billed for what it used."""

    def setUp(self) -> None:
        self.ledger = mock.Mock()
        self.ledger.return_value.record.return_value = mock.Mock(
            credits_charged=3, input_tokens=100, output_tokens=10, model='deepseek-v4-pro',
        )
        for target, double in (
            ('apps.ai.framework.models.usage.TokenLedger', self.ledger),
            ('apps.billing.services.AICreditMeterService', mock.Mock()),
        ):
            patcher = mock.patch(target, double)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.scope = mock.Mock(user=None, project=mock.Mock())

    @staticmethod
    def _running(tokens: int) -> dict:
        return {'kind': 'usage', 'usage': [{'model': 'deepseek-v4-pro', 'input_tokens': tokens, 'output_tokens': 10}]}

    def _watch(self, events, *, stop_after: int | None = None) -> list:
        transport = mock.Mock()
        transport.stream.return_value = events
        stream = ClaudeCode(transport).watch(cwd='/workspace/p', prompt='p', usage_scope=self.scope)
        seen = []
        try:
            for event in stream:
                seen.append(event)
                if stop_after is not None and len(seen) >= stop_after:
                    stream.close()
                    break
        except ConnectionError:
            pass
        return seen

    def _billed(self) -> list[int]:
        return [kwargs['input_tokens'] for _, kwargs in self.ledger.return_value.record.call_args_list]

    def test_should_bill_how_far_it_got_when_the_container_goes(self) -> None:
        def cut():
            yield {'kind': 'tool', 'name': 'Read'}
            yield self._running(100)
            yield self._running(250)
            raise ConnectionError('the container was removed')

        seen = self._watch(cut())

        self.assertEqual(self._billed(), [250])
        self.assertNotIn('usage', [event['kind'] for event in seen])

    def test_should_bill_how_far_it_got_when_nobody_reads_on(self) -> None:
        events = iter([self._running(100), {'kind': 'tool', 'name': 'Read'}, {'kind': 'tool', 'name': 'Edit'}])

        self._watch(events, stop_after=1)

        self.assertEqual(self._billed(), [100])

    def test_should_bill_the_final_figure_not_the_running_one(self) -> None:
        final = [{'model': 'deepseek-v4-pro', 'input_tokens': 300, 'output_tokens': 12}]
        self._watch(iter([self._running(250), {'kind': 'done', 'ok': True, 'usage': final}]))

        self.assertEqual(self._billed(), [300])

    def test_should_fall_back_to_the_running_figure_when_done_has_none(self) -> None:
        self._watch(iter([self._running(250), {'kind': 'done', 'ok': False, 'reason': 'boom'}]))

        self.assertEqual(self._billed(), [250])
