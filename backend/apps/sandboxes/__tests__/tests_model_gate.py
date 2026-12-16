"""The model gate: a sandbox reaches the model with a grant, never a key,
and every token that goes through it is billed."""

from __future__ import annotations

import json
from datetime import timedelta
from unittest import mock

import httpx
from django.test import TestCase, override_settings
from django.utils import timezone

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import ModelCall, ModelGrant, Sandbox
from apps.sandboxes.services.model_gate import ModelGate, ModelGrants, ModelMeter, SandboxModelAccess, UsageTap
from apps.sandboxes.__tests__._factories import seed_task

UPSTREAM = 'https://models.example/anthropic'


def _sse(*events: dict) -> list[bytes]:
    return [f"event: {e['type']}\ndata: {json.dumps(e)}\n\n".encode() for e in events]


START = {
    'type': 'message_start',
    'message': {'model': 'deepseek-v4-pro', 'usage': {
        'input_tokens': 100, 'cache_read_input_tokens': 20, 'cache_creation_input_tokens': 5, 'output_tokens': 1,
    }},
}
DELTA = {'type': 'message_delta', 'usage': {'output_tokens': 50}}
STOP = {'type': 'message_stop'}


class _Upstream:
    """Stands in for the model API. Records what reached it."""

    def __init__(self, *, status: int = 200, chunks: list[bytes] | None = None, content_type: str = 'text/event-stream') -> None:
        self.requests: list[httpx.Request] = []
        self._status = status
        self._chunks = _sse(START, DELTA, STOP) if chunks is None else chunks
        self._content_type = content_type

    def transport(self) -> httpx.MockTransport:
        return httpx.MockTransport(self._answer)

    def _answer(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        chunks = self._chunks

        async def body():
            for chunk in chunks:
                yield chunk

        return httpx.Response(
            self._status, content=body(),
            headers={'content-type': self._content_type, 'retry-after': '3', 'set-cookie': 'x=1'},
        )


def _sandbox(state: str = SandboxState.READY) -> Sandbox:
    task = seed_task()
    return Sandbox.objects.create(project=task.sprint.project, task=task, state=state)


@override_settings(
    MODEL_GATE_URL='http://backend:8000/model-gate',
    MODEL_GATE_UPSTREAM=UPSTREAM,
    MODEL_GATE_CREDENTIAL='sk-real',
)
class ModelGateTests(TestCase):
    def setUp(self) -> None:
        self.sandbox = _sandbox()
        opened = ModelGrants().open(sandbox=self.sandbox, kind='task_implementation')
        self.grant = opened.grant
        self.token = opened.token
        self.upstream = _Upstream()

    async def _reply(self, token: str | None = None, **over):
        request = {
            'path': 'v1/messages',
            'method': 'POST',
            'query': 'beta=true',
            'headers': {
                'content-type': 'application/json',
                'anthropic-version': '2023-06-01',
                'authorization': f'Bearer {self.token if token is None else token}',
                'x-api-key': 'sk-from-the-sandbox',
            },
            'body': b'{"model": "m", "messages": []}',
            **over,
        }
        client = httpx.AsyncClient(transport=self.upstream.transport())
        return await ModelGate(client=client).forward(**request)

    async def _forward(self, **over) -> tuple[int, dict[str, str], bytes]:
        reply = await self._reply(**over)
        if isinstance(reply.body, bytes):
            return reply.status, reply.headers, reply.body
        return reply.status, reply.headers, b''.join([chunk async for chunk in reply.body])

    async def test_should_send_a_turn_on_with_the_gates_credential(self) -> None:
        await self._forward()

        sent = self.upstream.requests[0]
        self.assertEqual(str(sent.url), f'{UPSTREAM}/v1/messages?beta=true')
        self.assertEqual(sent.headers['authorization'], 'Bearer sk-real')
        self.assertNotIn('x-api-key', sent.headers)
        self.assertEqual(sent.headers['anthropic-version'], '2023-06-01')
        self.assertEqual(sent.content, b'{"model": "m", "messages": []}')

    async def test_should_pass_the_answer_back_as_it_came(self) -> None:
        status, headers, body = await self._forward()

        self.assertEqual((status, body), (200, b''.join(_sse(START, DELTA, STOP))))
        self.assertEqual(headers, {'content-type': 'text/event-stream', 'retry-after': '3'})

    async def test_should_write_down_what_a_streamed_answer_cost(self) -> None:
        await self._forward()

        call = await ModelCall.objects.aget(grant=self.grant)
        self.assertEqual(
            (call.model, call.input_tokens, call.output_tokens, call.cached_input_tokens, call.cache_creation_input_tokens),
            ('deepseek-v4-pro', 100, 50, 20, 5),
        )

    async def test_should_write_it_down_before_the_answer_finishes(self) -> None:
        """A run that has its answer has its row, so closing the grant as
        the run ends cannot miss the last turn."""
        reply = await self._reply()
        seen = []
        async for chunk in reply.body:
            seen.append(chunk)
            if b'message_delta' in chunk:
                self.assertEqual(await ModelCall.objects.filter(grant=self.grant).acount(), 1)
        self.assertEqual(len(seen), 3)

    async def test_should_bill_an_answer_cut_off_partway(self) -> None:
        self.upstream = _Upstream(chunks=_sse(START))

        await self._forward()

        call = await ModelCall.objects.aget(grant=self.grant)
        self.assertEqual((call.input_tokens, call.output_tokens), (100, 1))

    async def test_should_write_down_what_a_whole_answer_cost(self) -> None:
        answer = {'model': 'deepseek-v4-pro', 'usage': {'input_tokens': 7, 'output_tokens': 3}}
        self.upstream = _Upstream(chunks=[json.dumps(answer).encode()], content_type='application/json')

        status, _, body = await self._forward()

        self.assertEqual((status, json.loads(body)), (200, answer))
        call = await ModelCall.objects.aget(grant=self.grant)
        self.assertEqual((call.input_tokens, call.output_tokens), (7, 3))

    async def test_should_write_nothing_for_an_answer_with_no_usage(self) -> None:
        self.upstream = _Upstream(status=429, chunks=[b'{"error": "rate_limited"}'], content_type='application/json')

        status, _, body = await self._forward()

        self.assertEqual((status, body), (429, b'{"error": "rate_limited"}'))
        self.assertEqual(await ModelCall.objects.acount(), 0)

    async def test_should_refuse_a_token_it_does_not_know(self) -> None:
        status, _, _ = await self._forward(token='not-a-token')

        self.assertEqual(status, 401)
        self.assertEqual(self.upstream.requests, [])

    async def test_should_refuse_once_the_run_closed_its_grant(self) -> None:
        await ModelGrant.objects.filter(pk=self.grant.pk).aupdate(revoked_at=timezone.now())

        status, _, _ = await self._forward()

        self.assertEqual(status, 401)

    async def test_should_refuse_once_the_grant_expires(self) -> None:
        await ModelGrant.objects.aupdate(expires_at=timezone.now() - timedelta(seconds=1))

        status, _, _ = await self._forward()

        self.assertEqual(status, 401)

    async def test_should_refuse_once_the_sandbox_is_gone(self) -> None:
        await Sandbox.objects.filter(pk=self.sandbox.pk).aupdate(state=SandboxState.FINISHED)

        status, _, _ = await self._forward()

        self.assertEqual(status, 401)

    async def test_should_refuse_anything_but_a_turn(self) -> None:
        for path, method in (('v1/models', 'GET'), ('v1/files', 'POST'), ('v1/messages', 'GET')):
            status, _, _ = await self._forward(path=path, method=method)
            self.assertEqual(status, 404, path)

        self.assertEqual(self.upstream.requests, [])

    async def test_should_answer_unavailable_without_a_credential(self) -> None:
        with self.settings(MODEL_GATE_CREDENTIAL='', DEEPSEEK_API_KEY=''):
            status, _, _ = await self._forward()

        self.assertEqual(status, 503)
        self.assertEqual(self.upstream.requests, [])

    async def test_should_use_the_instances_deepseek_key_without_its_own(self) -> None:
        with self.settings(MODEL_GATE_CREDENTIAL='', DEEPSEEK_API_KEY='sk-deepseek'):
            status, _, _ = await self._forward()

        self.assertEqual(status, 200)
        self.assertEqual(self.upstream.requests[0].headers['authorization'], 'Bearer sk-deepseek')

    async def test_should_answer_at_its_address(self) -> None:
        response = await self.async_client.post(
            '/model-gate/v1/messages', data=b'{}', content_type='application/json',
            headers={'authorization': 'Bearer not-a-token'},
        )

        self.assertEqual((response.status_code, response.content), (401, b'No such grant.\n'))

    async def test_should_take_a_turn_past_djangos_upload_limit(self) -> None:
        """A turn with images in it is far past a form's 2.5 MB."""
        response = await self.async_client.post(
            '/model-gate/v1/messages', data=b'x' * (3 * 1024 * 1024), content_type='application/json',
            headers={'authorization': 'Bearer not-a-token'},
        )

        self.assertEqual(response.status_code, 401)

    def test_should_keep_the_grant_out_of_the_address(self) -> None:
        opened = ModelGrants().open(sandbox=self.sandbox)

        self.assertEqual(opened.url, 'http://backend:8000/model-gate')
        self.assertNotIn(opened.token, opened.url)


class UsageTapTests(TestCase):
    def test_should_keep_the_largest_figure_each_count_reached(self) -> None:
        """A later event that leaves a count out, or reports it as zero,
        must not make a turn look cheaper."""
        tap = UsageTap()
        for chunk in _sse(START, {'type': 'message_delta', 'usage': {'input_tokens': 0, 'output_tokens': 9}}):
            tap.feed(chunk)

        self.assertEqual(tap.usage['input_tokens'], 100)
        self.assertEqual(tap.usage['output_tokens'], 9)
        self.assertTrue(tap.complete)

    def test_should_read_events_split_across_chunks(self) -> None:
        tap = UsageTap()
        whole = b''.join(_sse(START, DELTA))
        for i in range(0, len(whole), 7):
            tap.feed(whole[i:i + 7])

        self.assertEqual((tap.usage['input_tokens'], tap.usage['output_tokens']), (100, 50))

    def test_should_say_nothing_about_an_answer_that_did_not(self) -> None:
        tap = UsageTap()
        tap.read_whole(b'{"input_tokens": 12}')

        self.assertIsNone(tap.usage)


class ModelMeterTests(TestCase):
    def setUp(self) -> None:
        self.sandbox = _sandbox()
        self.grant = ModelGrants().open(sandbox=self.sandbox, kind='task_implementation').grant

    def _call(self, model: str = 'deepseek-v4-pro', tokens: int = 10, **over) -> ModelCall:
        return ModelCall.objects.create(grant=self.grant, model=model, input_tokens=tokens, output_tokens=tokens, **over)

    def test_should_settle_once_per_model_not_once_per_call(self) -> None:
        """Credits round up per ledger row, so a run's calls are summed."""
        self._call(tokens=10)
        self._call(tokens=5)
        self._call(model='deepseek-v4-flash', tokens=3)

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            billed = ModelMeter().settle(self.grant)

        self.assertEqual(billed, 3)
        entries = sorted((c.args[0]['model'], c.args[0]['input_tokens']) for c in settle.call_args_list)
        self.assertEqual(entries, [('deepseek-v4-flash', 3), ('deepseek-v4-pro', 15)])

    def test_should_bill_under_the_grants_heading_and_payer(self) -> None:
        self._call()

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            ModelMeter().settle(self.grant)

        _, scope, kind = settle.call_args.args
        self.assertEqual((scope.project, kind), (self.sandbox.project, 'task_implementation'))

    def test_should_bill_with_the_runs_own_account_when_given(self) -> None:
        self._call()
        scope = mock.Mock()

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            ModelMeter().settle(self.grant, scope=scope)

        self.assertIs(settle.call_args.args[1], scope)

    def test_should_not_bill_a_call_twice(self) -> None:
        self._call()

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            ModelMeter().settle(self.grant)
            ModelMeter().settle(self.grant)

        self.assertEqual(settle.call_count, 1)

    def test_should_write_the_ledger_row_and_charge_it(self) -> None:
        self._call()

        with mock.patch('apps.ai.framework.models.UsageSettlement.settle') as settle:
            ModelMeter().settle(self.grant)

        self.assertEqual(settle.call_args.kwargs['input_tokens'], 10)
        self.assertEqual(settle.call_args.kwargs['scope'].project, self.sandbox.project)

    def test_should_leave_calls_unbilled_when_billing_fails(self) -> None:
        """For the reconciler to try again, rather than marked as paid for."""
        self._call()

        with mock.patch('apps.ai.framework.models.AgentUsage.settle', side_effect=RuntimeError('no rate')):
            with self.assertRaises(RuntimeError):
                ModelMeter().settle(self.grant)

        self.assertTrue(ModelCall.objects.filter(settled_at__isnull=True).exists())

    def test_should_bill_what_a_finished_run_left_behind(self) -> None:
        call = self._call()
        ModelCall.objects.filter(pk=call.pk).update(created_at=timezone.now() - timedelta(minutes=10))
        ModelGrants.revoke(self.grant)

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            billed = ModelMeter().settle_unclaimed()

        self.assertEqual((billed, settle.call_count), (1, 1))

    def test_should_bill_a_running_grants_calls_nobody_billed(self) -> None:
        """A session stuck open, its worker gone, is still billed."""
        call = self._call()
        ModelCall.objects.filter(pk=call.pk).update(created_at=timezone.now() - timedelta(minutes=10))

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            self.assertEqual(ModelMeter().settle_unclaimed(), 1)

        settle.assert_called_once()

    def test_should_leave_fresh_calls_to_their_run(self) -> None:
        self._call()

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            self.assertEqual(ModelMeter().settle_unclaimed(), 0)

        settle.assert_not_called()

    def test_should_land_the_sweeps_bill_on_the_run_the_grant_was_for(self) -> None:
        from apps.ai.framework.models.usage_scope import UsageScope
        from apps.sprints.models import TaskRun

        run = TaskRun.objects.create(task=self.sandbox.task, kind='turn', agent_slug='tunde')
        grant = ModelGrants().open(sandbox=self.sandbox, scope=UsageScope(task_run_id=run.pk), kind='task_implementation').grant
        ModelCall.objects.create(grant=grant, model='deepseek-v4-pro', input_tokens=10, output_tokens=10)
        ModelCall.objects.filter(grant=grant).update(created_at=timezone.now() - timedelta(minutes=10))

        with mock.patch('apps.ai.framework.models.AgentUsage.settle') as settle:
            ModelMeter().settle_unclaimed()

        scope = settle.call_args.args[1]
        self.assertEqual(scope.task_run_id, run.pk)
        self.assertIsNotNone(scope.on_usage)


@override_settings(MODEL_GATE_URL='http://backend:8000/model-gate')
class SandboxModelAccessTests(TestCase):
    def setUp(self) -> None:
        self.sandbox = _sandbox()
        self.meter = mock.Mock(spec=ModelMeter)
        self.access = SandboxModelAccess(self.sandbox, meter=self.meter)

    def test_should_open_a_grant_per_run_recording_who_pays(self) -> None:
        scope = mock.Mock(user=None, task_run_id=None)

        first = self.access.open(scope=scope, kind='code_review')
        second = self.access.open(scope=scope, kind='code_review')

        self.assertNotEqual(first.token, second.token)
        self.assertEqual(set(ModelGrant.objects.values_list('usage_kind', flat=True)), {'code_review'})

    def test_should_revoke_the_grant_and_bill_it_with_the_runs_account_as_it_closes(self) -> None:
        scope = mock.Mock(user=None, task_run_id=None)
        lease = self.access.open(scope=scope, kind='code_review')

        self.access.close(lease)

        grant = ModelGrant.objects.get()
        self.assertIsNotNone(grant.revoked_at)
        self.meter.settle.assert_called_once_with(lease.grant, scope=scope)

    def test_should_bill_what_went_through_so_far_and_keep_the_grant_open(self) -> None:
        scope = mock.Mock(user=None, task_run_id=None)
        lease = self.access.open(scope=scope, kind='task_implementation')

        self.access.settle(lease)

        self.assertIsNone(ModelGrant.objects.get().revoked_at)
        self.meter.settle.assert_called_once_with(lease.grant, scope=scope)

    def test_should_not_raise_when_billing_a_reply_fails(self) -> None:
        self.meter.settle.side_effect = RuntimeError('ledger down')
        lease = self.access.open(scope=None, kind='')

        self.access.settle(lease)

    def test_should_not_raise_when_billing_fails(self) -> None:
        self.meter.settle.side_effect = RuntimeError('ledger down')
        lease = self.access.open(scope=None, kind='')

        self.access.close(lease)

        self.assertIsNotNone(ModelGrant.objects.get().revoked_at)


class ModelGrantsTests(TestCase):
    def test_should_keep_only_a_hash_of_the_token(self) -> None:
        token = ModelGrants().open(sandbox=_sandbox()).token

        self.assertFalse(ModelGrant.objects.filter(token_hash=token).exists())
        self.assertTrue(ModelGrant.objects.filter(token_hash=ModelGrants.hash(token)).exists())

    def test_should_count_a_grant_finished_once_its_sandbox_is(self) -> None:
        sandbox = _sandbox()
        grant = ModelGrants().open(sandbox=sandbox).grant
        Sandbox.objects.filter(pk=sandbox.pk).update(state=SandboxState.FINISHED)

        self.assertIn(grant, ModelGrant.objects.finished())
