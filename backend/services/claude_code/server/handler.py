"""HTTP routing: GET /health, POST /run, POST /run/stream, POST /run/input,
POST /run/answer, POST /run/interrupt, POST /run/end.

`/run` answers once, with the final text. `/run/stream` answers as the
agent works — one JSON object per line, ending with a `done` line that
carries what `/run` would have returned.

Errors return `{ok: false, reason: ...}` so the caller can branch on
the reason without parsing status codes — the same contract the aider
mapper uses next door. On a stream the status is already sent by the
time anything can go wrong, so the reason arrives in the `done` line
instead.
"""
from __future__ import annotations

import hmac
import json
import logging
from http.server import BaseHTTPRequestHandler
from pathlib import Path
from typing import Any

from services.claude_code.server.agent import ClaudeCodeAgent
from services.claude_code.server.attached_files import AttachedFiles
from services.claude_code.server.config import config
from services.claude_code.server.github_access import GithubAccess
from services.claude_code.server.model_endpoint import ModelEndpoint
from services.claude_code.server.answer_taken import AnswerTaken
from services.claude_code.server.scaffold import ScaffoldOutcome, run_scaffold
from services.claude_code.server.session_grant import SessionGrant
from services.claude_code.server.sessions import Sessions
from services.claude_code.server.skill_commands import SkillCommands
from services.claude_code.server.stream import NdjsonSink
from services.claude_code.server.turn_content import Content
from services.claude_code.server.working_style import WorkingStyle

logger = logging.getLogger(__name__)


class ClaudeCodeHandler(BaseHTTPRequestHandler):
    server_version = 'claude-code/1'
    _agent = ClaudeCodeAgent()

    def log_message(self, fmt: str, *args: Any) -> None:
        # Docker probes /health every 15s; at INFO those bury the
        # handful of /run lines that matter.
        level = logging.DEBUG if self.path == '/health' else logging.INFO
        logger.log(level, '%s %s', self.address_string(), fmt % args)

    def do_GET(self) -> None:  # noqa: N802 — stdlib API
        if self.path == '/health':
            self._send(200, {'ok': True})
            return
        self._send(404, {'ok': False, 'reason': 'not_found'})

    def do_POST(self) -> None:  # noqa: N802 — stdlib API
        if not self._is_caller_allowed():
            return
        if self.path == '/scaffold':
            self._scaffold()
            return
        if self.path == '/run/input':
            self._input()
            return
        if self.path == '/run/answer':
            self._answer()
            return
        if self.path in ('/run/interrupt', '/run/end'):
            self._control(interrupt=self.path == '/run/interrupt')
            return
        if self.path not in ('/run', '/run/stream'):
            self._send(404, {'ok': False, 'reason': 'not_found'})
            return
        payload = self._body()
        if payload is None:
            return

        files = AttachedFiles.parse(payload.get('files'))
        if files is None:
            self._send(400, {'ok': False, 'reason': 'bad_files'})
            return
        prompt = payload.get('prompt')
        if not isinstance(prompt, str) or not (prompt.strip() or files):
            self._send(400, {'ok': False, 'reason': 'prompt_required'})
            return
        cwd = self._resolve(payload.get('path'))
        if cwd is None:
            self._send(400, {'ok': False, 'reason': 'bad_path'})
            return

        schema = payload.get('schema')
        if schema is not None and not isinstance(schema, dict):
            self._send(400, {'ok': False, 'reason': 'bad_schema'})
            return

        where = payload.get('path')
        write = payload.get('write', False)
        if not isinstance(write, bool):
            self._send(400, {'ok': False, 'reason': 'bad_write'})
            return
        if write and not self._is_worktree(cwd):
            # Refused here rather than left to the mount. The mount
            # would refuse it too, but as a write error partway
            # through a run that had already spent minutes and money
            # deciding what to write.
            logger.warning('refused a write run over %s', where)
            self._send(403, {'ok': False, 'reason': 'not_writable'})
            return

        more_dirs = self._more_dirs(payload.get('more_paths', []), write=write)
        if more_dirs is None:
            self._send(400, {'ok': False, 'reason': 'bad_more_paths'})
            return

        interactive = payload.get('interactive', False)
        if not isinstance(interactive, bool):
            self._send(400, {'ok': False, 'reason': 'bad_interactive'})
            return
        persistent = payload.get('persistent', False)
        if not isinstance(persistent, bool):
            self._send(400, {'ok': False, 'reason': 'bad_persistent'})
            return

        agent_tools_url = payload.get('agent_tools_url', '')
        if not isinstance(agent_tools_url, str) or (agent_tools_url and not agent_tools_url.startswith(('http://', 'https://'))):
            self._send(400, {'ok': False, 'reason': 'bad_agent_tools_url'})
            return

        # Where a sandbox's agent reaches the model. Only a sandbox is sent
        # one, because only a sandbox holds no credential of its own. The
        # shared sidecar has its own, and refuses one: nothing it serves
        # should be answered by a model somebody else chose.
        model = None
        if payload.get('model') is not None:
            model = ModelEndpoint.parse(payload['model']) if config.sandboxed else None
            if model is None:
                self._send(400, {'ok': False, 'reason': 'bad_model'})
                return

        github, ok = self._github(payload)
        if not ok:
            return

        working_style = payload.get('working_style', WorkingStyle.DEFAULT)
        if not WorkingStyle.is_known(working_style):
            self._send(400, {'ok': False, 'reason': 'bad_working_style'})
            return

        unattended = payload.get('unattended', False)
        if not isinstance(unattended, bool):
            self._send(400, {'ok': False, 'reason': 'bad_unattended'})
            return

        # A step budget sized to the job. The mode bounds it; a caller can only ask.
        turns = payload.get('turns')
        if turns is not None and (isinstance(turns, bool) or not isinstance(turns, int) or turns < 1):
            self._send(400, {'ok': False, 'reason': 'bad_turns'})
            return

        agent_session = None
        if payload.get('agent_session') is not None:
            agent_session = SessionGrant.parse(payload['agent_session'])
            if agent_session is None:
                self._send(400, {'ok': False, 'reason': 'bad_agent_session'})
                return

        prompt = AttachedFiles(cwd).with_files(SkillCommands().expand(prompt), files)

        if self.path == '/run/stream':
            self._streamed(
                prompt, cwd, where, schema, write, interactive, agent_tools_url, agent_session, model,
                persistent=persistent, github=github, working_style=working_style, unattended=unattended, turns=turns,
                more_dirs=more_dirs,
            )
        else:
            self._collected(prompt, cwd, where, schema, write, model, turns=turns)

    def _is_caller_allowed(self) -> bool:
        """Only a caller holding the token may start or feed a run. Every
        sandbox shares a network, and a sidecar that answered anyone would
        let code in one sandbox drive the agent in another, or the shared
        one over every project's checkout. A sandbox started without a
        token refuses everything; the shared sidecar without one answers
        anyone, as it did before it had one."""
        if not config.sandboxed and not config.sidecar_token:
            return True
        sent = self.headers.get('Authorization', '')
        if config.sidecar_token and hmac.compare_digest(sent, f'Bearer {config.sidecar_token}'):
            return True
        logger.warning('refused a request from %s without the sandbox token', self.address_string())
        self._send(401, {'ok': False, 'reason': 'unauthorized'})
        return False

    def _input(self) -> None:
        """A message for a running session. 409 once it will read no
        more, so the sender keeps the message for the next one."""
        payload = self._body()
        if payload is None:
            return
        text = payload.get('text')
        files = AttachedFiles.parse(payload.get('files'))
        if files is None:
            self._send(400, {'ok': False, 'reason': 'bad_files'})
            return
        if not isinstance(text, str) or not (text.strip() or files):
            self._send(400, {'ok': False, 'reason': 'text_required'})
            return
        session = Sessions.get(str(payload.get('session') or ''))
        if session is None:
            self._send(404, {'ok': False, 'reason': 'no_session'})
            return
        content = SkillCommands().expand(text)
        if files and session.cwd is not None:
            content = AttachedFiles(session.cwd).with_files(content, files)
        said = payload.get('said')
        if not session.put(content, said=said if isinstance(said, str) else None):
            self._send(409, {'ok': False, 'reason': 'closed'})
            return
        self._send(202, {'ok': True})

    def _answer(self) -> None:
        """The developer's answer to a call the agent is waiting on, a question or a plan: `question` is the call's
        id, and the call's own kind reads the rest. 409 when nothing waits on it, answered already or the reply
        stopped, so the sender drops it."""
        payload = self._body()
        if payload is None:
            return
        question = payload.get('question')
        if not isinstance(question, str) or not question:
            self._send(400, {'ok': False, 'reason': AnswerTaken.BAD})
            return
        session = Sessions.get(str(payload.get('session') or ''))
        if session is None:
            self._send(404, {'ok': False, 'reason': 'no_session'})
            return
        taken = session.questions.answer(question, payload)
        if taken is not AnswerTaken.TAKEN:
            self._send(409 if taken is AnswerTaken.NOT_OPEN else 400, {'ok': False, 'reason': str(taken)})
            return
        self._send(202, {'ok': True})

    def _github(self, payload: dict[str, Any]) -> tuple[GithubAccess | None, bool]:
        """The repository a run brought for `gh`, and whether to go on. Only a sandbox
        takes one: the shared sidecar answers many developers at once. Anything else is refused here, with a 400."""
        if payload.get('github') is None:
            return None, True
        github = GithubAccess.parse(payload['github']) if config.sandboxed else None
        if github is None:
            self._send(400, {'ok': False, 'reason': 'bad_github'})
            return None, False
        return github, True

    def _control(self, *, interrupt: bool) -> None:
        """Stop the reply a session is giving, or end the session once it
        has. 409 once the session reads nothing more."""
        payload = self._body()
        if payload is None:
            return
        session = Sessions.get(str(payload.get('session') or ''))
        if session is None:
            self._send(404, {'ok': False, 'reason': 'no_session'})
            return
        done = session.interrupt() if interrupt else session.end()
        self._send(202 if done else 409, {'ok': done})

    def _scaffold(self) -> None:
        """Write a first commit's worth of files, with no model in it.

        Its own endpoint rather than a prompt to the agent: the road
        map knows exactly what it wants built, so asking a model to
        run a command it was given would spend tokens to reach the
        same tree less reliably.
        """
        payload = self._body()
        if payload is None:
            return

        argv = payload.get('argv')
        if not isinstance(argv, list) or not all(
            isinstance(part, str) for part in argv
        ):
            self._send(400, {'ok': False, 'reason': 'bad_argv'})
            return

        where = payload.get('path')
        cwd = self._writable(where)
        if cwd is None:
            self._send(400, {'ok': False, 'reason': 'bad_path'})
            return

        # NDJSON, like `/run/stream`: the CLI takes minutes on a cold
        # npm cache and somebody is watching it, so its output goes out
        # as it is printed rather than in a lump at the end. No
        # Content-Length — the body ends when the connection does.
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()

        sink = NdjsonSink(self.wfile)
        try:
            for item in run_scaffold(cwd=cwd, argv=argv):
                if isinstance(item, ScaffoldOutcome):
                    sink.done(ok=item.ok, reason=item.reason or None)
                    return
                sink.write({'kind': 'log', 'line': item.text})
        except OSError:
            # The caller hung up. Nothing to report to, and nothing
            # wrong with the service.
            logger.info('scaffold stream abandoned for path=%s', where)
        except Exception as exc:
            logger.exception('scaffold failed for path=%s', where)
            sink.done(
                ok=False, reason='scaffold_failed', detail=self._detail(exc),
            )

    @classmethod
    def _more_dirs(cls, more: Any, *, write: bool) -> list[Path] | None:
        """The folders a run works in beside its own, each held as its own is: in the workspace, and a throwaway tree
        to be written. None when one is not."""
        dirs = [cls._resolve(each) for each in more] if isinstance(more, list) else [None]
        if None in dirs or (write and not all(cls._is_worktree(each) for each in dirs)):
            return None
        return dirs

    @staticmethod
    def _is_worktree(cwd: Path) -> bool:
        """Whether this path is one project's own throwaway tree.

        The one question that decides whether an agent gets a pen. A
        checkout is every project's source and this container holds
        all of them; a worktree is one branch, cut for one task, and
        thrown away after. Only the second is somewhere a run may
        write, and saying so here means the rule is in the code rather
        than only in a compose file nobody reads at the same time.

        `<project>/<tree>` exactly, which is the layout the backend's
        `Worktrees` writes. Shallower than that is a whole project's
        trees or every project's at once, and neither is a place one
        ticket's run has any business writing.
        """
        try:
            inside = cwd.relative_to(config.worktree_root)
        except ValueError:
            return False
        return len(inside.parts) == 2

    @staticmethod
    def _writable(rel: Any) -> Path | None:
        """Like `_resolve`, but for a directory that does not exist yet.

        Scaffolding writes somewhere new, so the "must already be a
        directory" rule cannot apply — the containment check still
        does, and it is the half that matters.
        """
        if not isinstance(rel, str) or not rel or Path(rel).is_absolute():
            return None
        candidate = (config.workspace_root / rel).resolve()
        try:
            candidate.relative_to(config.workspace_root)
        except ValueError:
            return None
        return candidate

    def _collected(
        self, prompt: Content, cwd: Path, where: Any, schema: Any,
        write: bool = False, model: ModelEndpoint | None = None, *, turns: int | None = None,
    ) -> None:
        try:
            outcome = self._agent.run(
                prompt=prompt, cwd=cwd, schema=schema, write=write, model=model, turns=turns,
            )
        except TimeoutError:
            logger.warning('run timed out for path=%s', where)
            self._send(504, {'ok': False, 'reason': 'timeout'})
            return
        except Exception as exc:
            logger.exception('run failed for path=%s', where)
            self._send(500, {
                'ok': False, 'reason': 'run_failed',
                'detail': self._detail(exc),
            })
            return
        self._send(200, {'ok': True, **outcome.as_dict()})

    @staticmethod
    def _detail(exc: Exception) -> str:
        """The one line worth putting in front of whoever is reading.

        `run_failed` says a run failed, which the caller already knew
        from the 500. The SDK's own message is the part that names it
        — "Not logged in", a model that does not exist, a permission
        the CLI refused — and losing it is how a one-line
        misconfiguration turns into an afternoon spent reading the
        wrong logs.

        Truncated, because an SDK error can carry a whole transcript
        and the caller is putting this in a log line.
        """
        message = str(exc).strip() or type(exc).__name__
        return message[:300]

    def _streamed(
        self, prompt: Content, cwd: Path, where: Any, schema: Any,
        write: bool = False, interactive: bool = False, agent_tools_url: str = '',
        agent_session: SessionGrant | None = None, model: ModelEndpoint | None = None,
        *, persistent: bool = False, github: GithubAccess | None = None, working_style: str = WorkingStyle.DEFAULT,
        unattended: bool = False, turns: int | None = None, more_dirs: list[Path] | None = None,
    ) -> None:
        """Events as they happen. No Content-Length: the body ends when
        the connection does, which is what HTTP/1.0 means by done."""
        self.send_response(200)
        self.send_header('Content-Type', 'application/x-ndjson')
        self.send_header('Cache-Control', 'no-cache')
        self.end_headers()

        sink = NdjsonSink(self.wfile)
        try:
            outcome = self._agent.run(
                prompt=prompt, cwd=cwd, sink=sink,
                schema=schema, write=write, interactive=interactive, persistent=persistent,
                agent_tools_url=agent_tools_url, agent_session=agent_session, model=model,
                github=github, working_style=working_style, unattended=unattended, turns=turns,
                more_dirs=more_dirs or [],
            )
        except TimeoutError:
            logger.warning('run timed out for path=%s', where)
            sink.done(ok=False, reason='timeout')
        except OSError:
            # The caller hung up mid-run. Nothing to report to, and
            # nothing wrong with the service.
            logger.info('stream abandoned for path=%s', where)
        except Exception as exc:
            logger.exception('run failed for path=%s', where)
            sink.done(ok=False, reason='run_failed',
                      detail=self._detail(exc))
        else:
            sink.done(ok=True, outcome=outcome)

    @staticmethod
    def _resolve(rel: Any) -> Path | None:
        """The caller's path, resolved inside the workspace or refused.

        Absolute paths are rejected before resolving, so '/etc' never
        reaches the containment check; `..` is caught by it."""
        if not isinstance(rel, str) or not rel or Path(rel).is_absolute():
            return None
        candidate = (config.workspace_root / rel).resolve()
        try:
            candidate.relative_to(config.workspace_root)
        except ValueError:
            return None
        return candidate if candidate.is_dir() else None

    def _body(self) -> dict[str, Any] | None:
        """Parsed POST body, or None having already sent the error."""
        length = int(self.headers.get('Content-Length') or 0)
        if length <= 0 or length > config.MAX_REQUEST_BYTES:
            self._send(413, {'ok': False, 'reason': 'bad_length'})
            return None
        try:
            payload = json.loads(self.rfile.read(length))
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send(400, {'ok': False, 'reason': 'invalid_json'})
            return None
        if not isinstance(payload, dict):
            self._send(400, {'ok': False, 'reason': 'invalid_json'})
            return None
        return payload

    def _send(self, status: int, body: dict[str, Any]) -> None:
        data = json.dumps(body).encode('utf-8')
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(data)))
        self.end_headers()
        self.wfile.write(data)
