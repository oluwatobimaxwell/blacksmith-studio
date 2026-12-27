"""`SidecarTransport` — the HTTP hop to the `claude-code` container.

The sidecar mounts the same volume we do and resolves paths against
its own root, refusing anything that escapes. So a directory is handed
over by its name relative to the workspace, never by our absolute
path — that conversion is the wire format, which is why it lives here
rather than in the client.

Everything answers `None`, or yields nothing, rather than raising. A
sidecar being down is an outcome the caller should fall back from, not
an exception surfacing to someone mid-conversation.
"""

from __future__ import annotations

import http.client
import json
import logging
import os
import time
import urllib.error
import urllib.request
from pathlib import Path
from typing import TYPE_CHECKING, Any, Iterator

from services.developer.claude_code.waiting_calls import WaitingCalls

if TYPE_CHECKING:
    from services.developer.claude_code.github_access import GithubAccess
    from services.developer.claude_code.inbox import SessionInbox
    from services.developer.claude_code.model_access import ModelLease

__all__ = ['SidecarTransport']

logger = logging.getLogger(__name__)

SIDECAR_URL = os.environ.get('CLAUDE_CODE_URL', 'http://claude-code:8766')
#: What the shared sidecar answers to.
SIDECAR_TOKEN = os.environ.get('SIDECAR_TOKEN', '').strip()

#: Comfortably past the sidecar's own ceiling, so a slow run ends as
#: its timeout — a reason we can read — rather than as a dead socket.
#: A review that reads a repository runs for many minutes.
REQUEST_TIMEOUT_SECONDS = 1_860
#: How often a stop or an end is looked for, on whatever event comes next: a session says it is there every couple of
#: seconds, so looking on every one of a busy reply's events finds nothing sooner.
CONTROL_EVERY_SECONDS = 1.0
#: How long a session that beats may go without a word before it is taken for stopped: many beats missed, so a slow
#: moment is never mistaken for one.
SILENT_LIMIT_SECONDS = 30


class SidecarTransport:
    def __init__(
        self,
        *,
        url: str = SIDECAR_URL,
        workspace: Path | None = None,
        token: str = SIDECAR_TOKEN,
    ) -> None:
        """`token` is what the agent answers to: a sandbox's own, or by
        default the shared sidecar's."""
        self._url = url
        self._token = token
        self._workspace = workspace or Path(
            os.environ.get('CODEBASE_WORKSPACE', '/workspace'),
        )

    def scaffold(
        self, *, cwd: Path, argv: list[str],
    ) -> Iterator[dict[str, Any]]:
        """Ask the sidecar to write a first commit's worth of files,
        yielding its console output line by line.

        The one call here with no model behind it. It goes over the
        same hop as a run for one reason only: that container is the
        one with Node, and `blacksmith init` is an npm package.

        Yields `{kind: 'log', line: ...}` as the CLI prints, then one
        `{kind: 'done', ok: ...}`. Yields nothing at all when the
        sidecar is unreachable — the caller decides whether that is
        worth retrying, as everything else here does.
        """
        relative = self.relative(cwd)
        if relative is None:
            logger.warning(
                'scaffold: %s is outside the workspace %s',
                cwd, self._workspace,
            )
            return
        body = {'path': relative, 'argv': argv}
        try:
            with self._open('/scaffold', body) as response:
                for raw in response:
                    event = self.decode(raw)
                    if event is not None:
                        yield event
        except urllib.error.HTTPError as exc:
            # Answered and said no before any output: a path it would
            # not take, an argv it refused.
            self._log_refusal(exc)
        except urllib.error.URLError:
            logger.exception('scaffold: sidecar unreachable at %s', self._url)

    def run(
        self,
        *,
        cwd: Path,
        prompt: str,
        schema: dict[str, Any] | None = None,
        model: 'ModelLease | None' = None,
    ) -> dict[str, Any] | None:
        """A blocking run's whole payload — `text`, and `structured`
        when a schema was supplied."""
        body = self._body(cwd, prompt, schema, model=model)
        if body is None:
            return None
        try:
            with self._open('/run', body) as response:
                payload = json.loads(response.read())
        except urllib.error.HTTPError as exc:
            # Answered, and said no. Distinct from unreachable: the
            # sidecar is up and has a reason, and reporting this as a
            # network fault sends whoever reads the log looking at
            # the wrong layer entirely.
            self._log_refusal(exc)
            return None
        except urllib.error.URLError:
            logger.exception('claude code: unreachable at %s', self._url)
            return None
        except (OSError, http.client.HTTPException):
            logger.warning('claude code: the answer from %s was cut off', self._url, exc_info=True)
            return None
        except (json.JSONDecodeError, ValueError):
            logger.exception('claude code: returned invalid JSON')
            return None

        if not payload.get('ok'):
            logger.warning('claude code: refused: %s', payload.get('reason'))
            return None
        return payload

    def stream(
        self,
        *,
        cwd: Path,
        prompt: str,
        schema: dict[str, Any] | None = None,
        write: bool = False,
        inbox: 'SessionInbox | None' = None,
        agent_tools_url: str = '',
        agent_session: dict[str, Any] | None = None,
        model: 'ModelLease | None' = None,
        persistent: bool = False,
        github: 'GithubAccess | None' = None,
        working_style: str = '',
        unattended: bool = False,
        turns: int | None = None,
        more_dirs: tuple[Path, ...] = (),
    ) -> Iterator[dict[str, Any]]:
        """One event per step, as the agent produces them.

        With an `inbox` the session stays open to input: the sidecar
        names it in a `session` event, and what is waiting in the inbox
        is passed in as the stream goes. That event is consumed here.

        `persistent` keeps the session answering message after message
        until it has waited long enough with nothing said. Waiting or
        replying, it sends a `heartbeat` every couple of seconds, consumed
        here: each is a chance to pass on what was written and what was
        asked of it, a reply stopped or the session ended. A beat that says
        how often they come is a promise to keep coming: from then on, a
        session silent for `SILENT_LIMIT_SECONDS` has stopped, and the
        stream ends with an `unresponsive` event rather than waiting out
        the request's own half hour. A sidecar too old to promise is
        waited for as before."""
        body = self._body(cwd, prompt, schema, write, model=model)
        if body is None:
            return
        if inbox is not None:
            body['interactive'] = True
            opening = inbox.opening_files()
            if opening:
                body['files'] = [file._asdict() for file in opening]
        if persistent:
            body['persistent'] = True
        if github is not None:
            body['github'] = github.as_body()
        if working_style:
            body['working_style'] = working_style
        if unattended:
            body['unattended'] = True
        if agent_tools_url:
            body['agent_tools_url'] = agent_tools_url
        if agent_session is not None:
            body['agent_session'] = agent_session
        if turns:
            body['turns'] = turns
        if more_dirs:
            more = [self.relative(each) for each in more_dirs]
            if None in more:
                logger.warning('claude code: a folder beside %s is outside the workspace %s', cwd, self._workspace)
                return
            body['more_paths'] = more
        opened: str | None = None
        waiting = WaitingCalls()
        ended = False
        steady = False
        next_control = 0.0
        try:
            with self._open('/run/stream', body) as response:
                for raw in response:
                    event = self.decode(raw)
                    if event is None:
                        continue
                    kind = event.get('kind')
                    waiting.see(event)
                    if kind == 'session':
                        opened = str(event.get('id') or '') or None
                    elif kind != 'heartbeat':
                        yield event
                    elif not steady and event.get('every'):
                        steady = self._expect_beats(response)
                    if opened and inbox is not None and not ended:
                        self._relay(opened, inbox)
                        if waiting:
                            self._hand_over_answers(opened, inbox)
                        if time.monotonic() >= next_control:
                            next_control = time.monotonic() + CONTROL_EVERY_SECONDS
                            ended = self._control(opened, inbox)
        except urllib.error.HTTPError as exc:
            self._log_refusal(exc)
        except urllib.error.URLError:
            logger.exception('claude code: unreachable at %s', self._url)
        except (OSError, http.client.HTTPException) as exc:
            if steady and isinstance(exc, TimeoutError):
                logger.warning('claude code: session %s was silent for %ss; taking it for stopped', opened, SILENT_LIMIT_SECONDS)
                yield {'kind': 'unresponsive'}
                return
            # Cut off partway: the sandbox was removed as the run was
            # stopped, or the connection dropped. The events so far stand.
            logger.warning('claude code: the stream from %s ended early', self._url, exc_info=True)

    @staticmethod
    def _expect_beats(response: Any) -> bool:
        """Wait no longer than `SILENT_LIMIT_SECONDS` for the next line of a stream that has promised to beat. False
        when its socket cannot be reached, which leaves it waited for as before."""
        sock = getattr(getattr(getattr(response, 'fp', None), 'raw', None), '_sock', None)
        if sock is None:
            return False
        sock.settimeout(SILENT_LIMIT_SECONDS)
        return True

    def _relay(self, session: str, inbox: 'SessionInbox') -> None:
        """Pass each waiting message into the session. One the sidecar
        will not take stays waiting: the session has closed, and the
        next one gets it."""
        for message in inbox.waiting():
            body: dict[str, Any] = {'session': session, 'text': message.text, 'said': message.said or message.text}
            if message.files:
                body['files'] = [file._asdict() for file in message.files]
            try:
                with self._open('/run/input', body, timeout=10):
                    pass
            except urllib.error.HTTPError as exc:
                self._log_refusal(exc)
                return
            except urllib.error.URLError:
                logger.warning('claude code: could not pass a message to %s', session, exc_info=True)
                return
            inbox.delivered(message.id)

    def _hand_over_answers(self, session: str, inbox: 'SessionInbox') -> None:
        """Pass each answer to the question its agent is waiting on. One the sidecar refuses is not waited on any
        more (answered already, or the reply stopped), so it is dropped; one that cannot reach it is tried again."""
        for answer in inbox.answers():
            try:
                with self._open('/run/answer', answer.payload(session), timeout=10):
                    pass
            except urllib.error.HTTPError as exc:
                self._log_refusal(exc)
            except urllib.error.URLError:
                logger.warning('claude code: could not pass an answer to %s', session, exc_info=True)
                return
            inbox.answer_handed_over(answer.question)

    def _control(self, session: str, inbox: 'SessionInbox') -> bool:
        """Pass on a stop or an end the developer asked for, answering
        whether the session was told to end: told once, nothing more is
        passed on. Ending stops the reply in progress first, so the session
        ends now rather than after it."""
        ending = inbox.take_end()
        if inbox.take_interrupt() or ending:
            self._post_control('/run/interrupt', session)
        if ending:
            self._post_control('/run/end', session)
        return ending

    def _post_control(self, route: str, session: str) -> None:
        try:
            with self._open(route, {'session': session}, timeout=10):
                pass
        except urllib.error.HTTPError as exc:
            self._log_refusal(exc)
        except urllib.error.URLError:
            logger.warning('claude code: could not reach %s for %s', route, session, exc_info=True)

    # ── pure ───────────────────────────────────────────────────────

    def relative(self, cwd: Path) -> str | None:
        """`cwd` named from the workspace root, or None when it sits
        outside — which the sidecar would refuse anyway."""
        try:
            return str(Path(cwd).resolve().relative_to(
                self._workspace.resolve(),
            ))
        except (ValueError, OSError):
            return None

    def _body(
        self, cwd: Path, prompt: str, schema: dict[str, Any] | None,
        write: bool = False, *, model: 'ModelLease | None' = None,
    ) -> dict[str, Any] | None:
        """`model` is where a sandbox's agent reaches the model: the model
        gate, and the run's grant to send it. The shared sidecar holds its
        own credential and is sent none."""
        rel = self.relative(cwd)
        if rel is None:
            logger.warning(
                'claude code: %s is outside the workspace %s',
                cwd, self._workspace,
            )
            return None
        body: dict[str, Any] = {'path': rel, 'prompt': prompt}
        if schema is not None:
            body['schema'] = schema
        if write:
            # Sent only when asked for. An older sidecar ignores the
            # key and answers as a reader, which is the safe half of
            # that mismatch: the run writes nothing rather than
            # writing somewhere nobody checked.
            body['write'] = True
        if model is not None:
            body['model'] = {'url': model.url, 'token': model.token}
        return body

    @classmethod
    def _log_refusal(cls, exc: urllib.error.HTTPError) -> None:
        """What the sidecar actually said, at the top of the log.

        Its body carries the reason — an unauthenticated CLI, a path
        it would not take, a run that died. Swallowing that and
        printing a stack trace about sockets is how a five-word answer
        turns into an afternoon."""
        logger.error(
            'claude code: refused with HTTP %s — %s',
            exc.code, cls._reason(exc),
        )

    @staticmethod
    def _reason(exc: urllib.error.HTTPError) -> str:
        try:
            body = exc.read().decode('utf-8', 'replace').strip()
        except Exception:
            return exc.reason or 'no detail'
        if not body:
            return exc.reason or 'no detail'
        try:
            parsed = json.loads(body)
        except (json.JSONDecodeError, ValueError):
            return body[:400]
        if isinstance(parsed, dict):
            # `detail` first: `reason` is our own short code, and the
            # detail is the sidecar quoting whatever actually refused.
            return str(
                parsed.get('detail')
                or parsed.get('reason')
                or parsed.get('error')
                or parsed,
            )[:400]
        return body[:400]

    @staticmethod
    def decode(raw: bytes) -> dict[str, Any] | None:
        line = raw.strip()
        if not line:
            return None
        try:
            event = json.loads(line)
        except (json.JSONDecodeError, ValueError):
            logger.warning('claude code: undecodable stream line')
            return None
        return event if isinstance(event, dict) else None

    # ── the effect boundary ────────────────────────────────────────

    def _open(self, route: str, body: dict[str, Any], *, timeout: float = REQUEST_TIMEOUT_SECONDS) -> Any:
        request = urllib.request.Request(
            url=f'{self._url}{route}',
            data=json.dumps(body).encode('utf-8'),
            method='POST',
            headers={
                'Content-Type': 'application/json',
                **({'Authorization': f'Bearer {self._token}'} if self._token else {}),
            },
        )
        return urllib.request.urlopen(request, timeout=timeout)
