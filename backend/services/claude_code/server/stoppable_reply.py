"""`StoppableReply` — a reply that is not part of a persistent session, stopped when the developer asks."""

from __future__ import annotations

import asyncio
import logging
from collections.abc import Awaitable

from services.claude_code.server.outcome import INTERRUPTED, Outcome
from services.claude_code.server.sessions import Session

__all__ = ['StoppableReply']

logger = logging.getLogger(__name__)


class StoppableReply:
    """A persistent session stops its reply itself (`PersistentSession`); a single reply open to input has nobody
    watching for that, so it is cut short here once its session is interrupted. What it did and said stands, and its
    bill is the usage it reported as it went."""

    @staticmethod
    async def run(reply: Awaitable[Outcome], session: Session | None) -> Outcome:
        if session is None:
            return await reply
        answering = asyncio.ensure_future(reply)
        stop = asyncio.ensure_future(session.interrupted.wait())
        try:
            done, _ = await asyncio.wait({answering, stop}, return_when=asyncio.FIRST_COMPLETED)
        finally:
            stop.cancel()
        if answering in done:
            return answering.result()
        logger.info('session %s: stopping the reply as asked', session.id)
        answering.cancel()
        try:
            await answering
        except asyncio.CancelledError:
            pass
        return Outcome(stopped=INTERRUPTED)
