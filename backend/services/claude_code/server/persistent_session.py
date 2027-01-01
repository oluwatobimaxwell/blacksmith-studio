"""`PersistentSession` — one Claude Code session that answers message after message.

The way the CLI is used: a message goes in, the agent works and replies,
and the session waits for the next. Messages written while it works wait
their turn and go in together once the reply is done. The session ends
when nothing has been said for `config.idle_seconds`, or when it is told
to end; a reply in progress can be interrupted without ending it. Told to
end mid-reply, the reply is interrupted, and cut short if it has not
stopped within `config.end_grace_seconds`: a command that never exits
must not keep the session open. It says it is still there every
`config.heartbeat_seconds`, waiting or replying, so whoever streams it
can pass on a stop or an end however quiet the agent is, and tell a
quiet agent from a sidecar that has stopped: each beat says how often
they come, from the moment the session starts until it ends.

Each reply is billed on its own: its `reply_end` event carries what that
reply cost, from a running total started afresh for it. After a reply,
Claude Code may predict what the developer sends next: a `suggestion`.
"""
from __future__ import annotations

import asyncio
import logging
from typing import Any, Callable

from services.claude_code.server.event_shaping import EventShaping
from services.claude_code.server.task_board import TaskBoard
from services.claude_code.server.config import config
from services.claude_code.server.events import HEARTBEAT, READY, REPLY_END, RESULT, TEXT, USAGE, WORKING, AgentEvent
from services.claude_code.server.held_suggestion import HeldSuggestion
from services.claude_code.server.outcome import Outcome
from services.claude_code.server.plan_command import PlanCommand
from services.claude_code.server.refusal import Refusal
from services.claude_code.server.reply_limit import ReplyLimit
from services.claude_code.server.running_usage import RunningUsage
from services.claude_code.server.session_messages import SessionMessages
from services.claude_code.server.sessions import CLOSE, Session
from services.claude_code.server.turn_content import Content, TurnContent

__all__ = ['PersistentSession']

logger = logging.getLogger(__name__)


class PersistentSession:
    #: How long to wait before each ask to carry on, after the model's provider refused a reply in a way trying again
    #: may get past (busy, down): one wait a try.
    RETRY_WAITS = (5.0, 20.0)
    #: The ask: the agent picks up where the refusal cut it off, in the same session.
    CARRY_ON = 'The AI service failed in the middle of your reply. Carry on from where you were cut off.'

    def __init__(self, *, options: Any, prompt: Content, session: Session, emit: Callable[[AgentEvent], None]) -> None:
        self._options = options
        self._prompt = prompt
        self._session = session
        self._emit = emit
        self._last = ''
        #: The latest reply was refused by the model's provider in a way trying again may get past.
        self._refused = False
        self._suggestion = HeldSuggestion(emit)
        #: The agent's task list, kept across the session's replies, as the CLI keeps it.
        self._tasks = TaskBoard()

    async def run(self) -> Outcome:
        from claude_agent_sdk import ClaudeSDKClient

        beat = asyncio.create_task(self._beat())
        try:
            async with ClaudeSDKClient(options=self._options) as client, \
                    SessionMessages(client, suggestion=self._suggestion) as messages:
                content: Content | None = self._prompt
                while content is not None:
                    await self._reply(client, messages, content)
                    content = await self._next()
        finally:
            beat.cancel()
        # Every reply was billed as it ended, so the session's own ending carries no bill.
        return Outcome(text=self._last, usage=[])

    async def _reply(self, client: Any, messages: SessionMessages, content: Content) -> None:
        """One message in, the agent's work and reply out, and its bill. A reply the model's provider refused in a way
        trying again may get past is asked to carry on, a few times, before it ends."""
        self._session.interrupted.clear()
        self._refused = False
        self._suggestion.replying()
        self._emit(AgentEvent(WORKING))
        usage = RunningUsage()
        said: list[str] = []
        is_planned, content = PlanCommand.split(content)
        if is_planned:
            await self._session.plan.enter(client, self._emit)
        try:
            await self._answer(client, messages, TurnContent.prompt(content), usage, said)
            for wait in self.RETRY_WAITS:
                if not self._refused or self._session.interrupted.is_set():
                    break
                logger.warning('session %s: the provider refused a reply; asking again in %ss', self._session.id, wait)
                await asyncio.sleep(wait)
                await self._answer(client, messages, self.CARRY_ON, usage, said)
        finally:
            await self._session.plan.leave()
        self._last = '\n'.join(said) or self._last
        self._emit(AgentEvent(REPLY_END, usage=usage.entries(), text=self._last))
        self._suggestion.ended()

    async def _answer(
        self, client: Any, messages: SessionMessages, prompt: Any, usage: RunningUsage, said: list[str]
    ) -> None:
        """One ask of the reply, its work drained until its result."""
        await client.query(prompt)
        drain = asyncio.create_task(self._drain(messages, usage, said))
        beside = [
            asyncio.create_task(self._stop_when_interrupted(client)),
            asyncio.create_task(self._cut_when_ending(drain)),
        ]
        try:
            await self._settled(client, drain)
        finally:
            for task in beside:
                task.cancel()

    async def _settled(self, client: Any, drain: 'asyncio.Task[None]') -> None:
        """The reply, done, run past its time, cut short, or failed. One that fails other than with the agent's own
        result error is raised: it ends the session."""
        limit = ReplyLimit(config.timeout_seconds, self._session.questions)
        done: set = set()
        while not done:
            done, _ = await asyncio.wait({drain}, timeout=limit.left())
            if not done and limit.is_spent():
                logger.warning('a reply ran past %ss; interrupting it', config.timeout_seconds)
                drain.cancel()
                await client.interrupt()
                return
        if drain.cancelled():
            logger.warning('session %s: the reply did not stop when asked; cut short to end it', self._session.id)
            return
        exc = drain.exception()
        if exc is None:
            return
        from claude_agent_sdk import ResultError

        if not isinstance(exc, ResultError):
            raise exc
        logger.warning('a reply ended early: %s', exc.subtype)

    async def _beat(self) -> None:
        while True:
            await asyncio.sleep(config.heartbeat_seconds)
            self._emit(AgentEvent(HEARTBEAT, every=config.heartbeat_seconds))

    async def _cut_when_ending(self, drain: 'asyncio.Task[None]') -> None:
        """Told to end: the reply is interrupted with the session (`Session.end`), and cut short if it is still going
        after the grace."""
        await self._session.ending.wait()
        await asyncio.sleep(config.end_grace_seconds)
        drain.cancel()

    async def _drain(self, messages: SessionMessages, usage: RunningUsage, said: list[str]) -> None:
        shaping = EventShaping(self._tasks)
        async for message in messages.reply():
            if usage.add(message):
                self._emit(AgentEvent(USAGE, usage=usage.entries()))
            for event in shaping.of(message):
                self._emit(event)
                if event.kind == TEXT:
                    said.append(event.detail['text'])
                elif event.kind == RESULT:
                    # Asked again past a busy or failing provider, and said once the reply ends if it still refused.
                    self._refused = bool(event.detail.get('refused'))
                    if event.detail.get('text'):
                        said[:] = [event.detail['text']]

    async def _stop_when_interrupted(self, client: Any) -> None:
        await self._session.interrupted.wait()
        logger.info('interrupting the reply in session %s', self._session.id)
        self._session.questions.withdraw(Refusal.stopped())
        await client.interrupt()

    async def _next(self) -> Content | None:
        """The next message, everything written meanwhile with it, or None
        when the session should end."""
        waiting = self._session.waiting()
        if not waiting:
            self._emit(AgentEvent(READY, refused=self._refused))
            waiting = await self._wait()
        if not waiting or CLOSE in waiting:
            return None
        return TurnContent.joined(waiting)

    async def _wait(self) -> list[Any]:
        try:
            first = await asyncio.wait_for(self._session.next(), timeout=config.idle_seconds)
        except asyncio.TimeoutError:
            pass
        else:
            return [first, *self._session.waiting()]
        logger.info('session %s waited %ss with nothing said; ending it', self._session.id, config.idle_seconds)
        return []
