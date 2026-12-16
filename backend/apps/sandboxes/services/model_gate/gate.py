"""`ModelGate` — a sandbox's only way to the model.

The sandbox's agent is pointed here instead of at the model API, with
its run's grant as its bearer token. The gate checks the grant, swaps in
the credential the sandbox never holds, and forwards. The same shape as
the git gate, for the other thing a sandbox needs from outside.

Once the agent may run anything, anything in its environment can be
printed. So the environment holds nothing worth printing: a grant that
reaches the model through here for as long as its run lasts.

And whatever does come through is metered here, not reported by the
sidecar afterwards: every answer's usage is read as it streams past and
written down against the grant before its last bytes reach the sandbox.
A program the agent started, calling the model on its own, is billed to
the run like the agent is.
"""

from __future__ import annotations

import logging
from typing import AsyncIterator

import httpx
from asgiref.sync import sync_to_async
from django.conf import settings

from utils.instance import InstanceValues

from apps.sandboxes.models import ModelGrant
from apps.sandboxes.services.gate_reply import GateReply
from apps.sandboxes.services.model_gate.grants import ModelGrants
from apps.sandboxes.services.model_gate.meter import ModelMeter
from apps.sandboxes.services.model_gate.upstream import UpstreamClient
from apps.sandboxes.services.model_gate.usage_tap import UsageTap

__all__ = ['ModelGate']

logger = logging.getLogger(__name__)

#: What the agent may ask for: a turn, and the count it takes before one.
PATHS = frozenset({'v1/messages', 'v1/messages/count_tokens'})

#: Passed on as the CLI sent them. Nothing else of the sandbox's request
#: goes further, and in particular not its own `authorization`.
FORWARDED = ('content-type', 'accept', 'anthropic-version', 'anthropic-beta')
#: Passed back to the CLI, which reads them to pace its retries.
RETURNED = ('content-type', 'retry-after', 'x-should-retry')

BEARER = 'bearer '


class ModelGate:
    def __init__(
        self,
        *,
        grants: ModelGrants | None = None,
        meter: ModelMeter | None = None,
        client: httpx.AsyncClient | None = None,
    ) -> None:
        self._grants = grants or ModelGrants()
        self._meter = meter or ModelMeter()
        self._client = client

    @staticmethod
    def _credential() -> str:
        """Its own key where the server sets one; else the DeepSeek key the
        setup wizard saved, since the upstream is DeepSeek's."""
        return settings.MODEL_GATE_CREDENTIAL or InstanceValues.get('DEEPSEEK_API_KEY')

    async def forward(
        self,
        *,
        path: str,
        method: str,
        query: str,
        headers: dict[str, str],
        body: bytes,
    ) -> GateReply:
        if method != 'POST' or path not in PATHS:
            return GateReply.said(404, 'Not something a sandbox may ask the model for.')
        credential = await sync_to_async(self._credential)()
        if not credential:
            logger.error('model gate: no credential is set, so no sandbox can reach the model')
            return GateReply.said(503, 'The model is not available.')
        grant = await self._grants.afind(self._token(headers))
        if grant is None:
            return GateReply.said(401, 'No such grant.')

        client = self._client or UpstreamClient.get()
        request = client.build_request(
            'POST',
            f"{settings.MODEL_GATE_UPSTREAM.rstrip('/')}/{path}",
            params=query or None,
            content=body,
            headers={
                **{name: headers[name] for name in FORWARDED if name in headers},
                'authorization': f'Bearer {credential}',
            },
        )
        try:
            upstream = await client.send(request, stream=True)
        except httpx.HTTPError:
            logger.warning('model gate: upstream unreachable', exc_info=True)
            return GateReply.said(502, 'The model could not be reached.')

        streamed = 'text/event-stream' in upstream.headers.get('content-type', '')
        return GateReply(
            status=upstream.status_code,
            headers={name: upstream.headers[name] for name in RETURNED if name in upstream.headers},
            body=self._relayed(upstream, grant) if streamed else await self._whole(upstream, grant),
        )

    async def _relayed(self, upstream: httpx.Response, grant: ModelGrant) -> AsyncIterator[bytes]:
        """A streamed answer, passed on as it arrives. Its usage is written
        down on the chunk that completes it, before that chunk goes on, so
        the run never has its answer ahead of its row. One cut off partway
        is still written down, for what it had reached."""
        tap = UsageTap()
        recorded = False
        try:
            async for chunk in upstream.aiter_bytes():
                tap.feed(chunk)
                if tap.complete and not recorded:
                    await self._meter.arecord(grant, tap.usage)
                    recorded = True
                yield chunk
        finally:
            if not recorded and tap.usage is not None:
                await self._meter.arecord(grant, tap.usage)
            await upstream.aclose()

    async def _whole(self, upstream: httpx.Response, grant: ModelGrant) -> bytes:
        """An answer that was not streamed, read whole so it is counted
        before any of it is passed on."""
        try:
            body = await upstream.aread()
        finally:
            await upstream.aclose()
        tap = UsageTap()
        tap.read_whole(body)
        if tap.usage is not None:
            await self._meter.arecord(grant, tap.usage)
        return body

    @staticmethod
    def _token(headers: dict[str, str]) -> str:
        """The grant, sent the way the CLI sends a credential."""
        value = headers.get('authorization', '')
        return value[len(BEARER):].strip() if value.lower().startswith(BEARER) else ''
