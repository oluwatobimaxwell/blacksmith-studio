"""`Connection` — the connection to us the agent keeps open: reporting on the machine, taking deploys and saying how
they go, until told it was removed."""

from __future__ import annotations

import asyncio
import json
import logging
from typing import Callable

from services.machine_agent.agent.outbox import Outbox

import websockets
from websockets.exceptions import ConnectionClosed, InvalidStatus, WebSocketException

__all__ = ['Connection', 'Removed']

logger = logging.getLogger('agent')

#: Closed with this when our side no longer knows the secret.
UNKNOWN = 4401
#: Refused this many times in a row before the agent believes it was removed, not that something passed went wrong.
REFUSALS_BEFORE_GONE = 3
#: How long one report may take, Docker included, before it is let go and the next one tried.
REPORT_TIMEOUT_SECONDS = 45
#: Reports that failed in a row before the connection is made again: connected but silent is not left standing.
FAILED_REPORTS_BEFORE_RECONNECT = 5


class Removed(Exception):
    """The machine was removed from its workspace."""


class Connection:
    def __init__(
        self, url: str, secret: str, report: Callable[[bool], dict], every: float,
        outbox: Outbox, received: Callable[[dict], None],
    ) -> None:
        self._url = url
        self._secret = secret
        self._report = report
        self._every = every
        self._outbox = outbox
        self._received = received

    async def keep(self) -> None:
        """Connected for good: reconnects after any drop, waiting longer each time up to a minute. Raises `Removed`."""
        wait, refused = 1.0, 0
        while True:
            try:
                await self._once()
                wait, refused = 1.0, 0
            except InvalidStatus as exc:
                refused = refused + 1 if exc.response.status_code in (401, 403) else 0
                if refused >= REFUSALS_BEFORE_GONE:
                    raise Removed() from exc
            except ConnectionClosed as exc:
                if exc.rcvd is not None and exc.rcvd.code == UNKNOWN:
                    raise Removed() from exc
            except WebSocketException as exc:
                # A handshake cut short, as while our side restarts.
                logger.info('Could not connect (%s). Trying again in %ss.', exc, int(wait))
            except OSError as exc:
                logger.info('Could not reach Blacksmith Experience (%s). Trying again in %ss.', exc, int(wait))
            except Removed:
                raise
            except Exception:
                # Whatever else broke the connection, the agent connects again rather than stop for good.
                logger.exception('The connection failed. Trying again in %ss.', int(wait))
            await asyncio.sleep(wait)
            wait = min(wait * 2, 60.0)

    async def _once(self) -> None:
        """One connection: reading what we send, reporting, and sending what the agent has to say, side by side. When
        any of the three ends, so does the connection, and `keep` makes a new one: a reporter or sender that died
        does not leave the agent connected and silent."""
        headers = {'Authorization': f'Bearer {self._secret}'}
        async with websockets.connect(self._url, additional_headers=headers, ping_interval=20, ping_timeout=20) as socket:
            logger.info('Connected.')
            tasks = [
                asyncio.create_task(self._reading(socket)),
                asyncio.create_task(self._reporting(socket)),
                asyncio.create_task(self._sending(socket)),
            ]
            try:
                done, _ = await asyncio.wait(tasks, return_when=asyncio.FIRST_COMPLETED)
            finally:
                for task in tasks:
                    task.cancel()
                await asyncio.gather(*tasks, return_exceptions=True)
            for task in done:
                task.result()

    async def _reading(self, socket) -> None:
        async for raw in socket:
            try:
                message = json.loads(raw)
            except ValueError:
                logger.warning('Left a message that was not JSON.')
                continue
            if message.get('type') == 'removed':
                raise Removed()
            try:
                self._received(message)
            except Exception:
                # One message the agent could not handle is no reason to drop the connection.
                logger.exception('Could not handle a %s message.', message.get('type'))

    async def _sending(self, socket) -> None:
        while True:
            message = await self._outbox.take()
            try:
                await socket.send(json.dumps(message))
            except BaseException:
                self._outbox.put_back(message)
                raise

    async def _reporting(self, socket) -> None:
        """How the machine stands, every `every` seconds, read in a thread so a slow Docker holds nothing else up. A
        read still running is waited on rather than started again beside it; one that fails or takes too long is
        skipped, the full one tried again until it goes. Past `FAILED_REPORTS_BEFORE_RECONNECT` in a row the
        connection ends and is made again, so a runner whose reports stopped does not stay connected and silent."""
        full, failed = True, 0
        reading: asyncio.Future | None = None
        while True:
            reading = reading or asyncio.ensure_future(asyncio.to_thread(self._report, full))
            done, _ = await asyncio.wait({reading}, timeout=REPORT_TIMEOUT_SECONDS)
            if done:
                finished, reading = reading, None
                try:
                    report = finished.result()
                except Exception as exc:
                    failed += 1
                    logger.warning('Could not read how the machine stands (%s).', exc or type(exc).__name__)
                else:
                    await socket.send(json.dumps({'type': 'report', **report}))
                    full, failed = False, 0
            else:
                failed += 1
                logger.warning('Reading how the machine stands is taking over %ss.', REPORT_TIMEOUT_SECONDS)
            if failed >= FAILED_REPORTS_BEFORE_RECONNECT:
                raise ConnectionError(f'{failed} reports in a row could not be read.')
            await asyncio.sleep(self._every)
