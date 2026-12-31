"""Spawns Claude Code over a repository and streams back what it does."""
from __future__ import annotations

import asyncio
import logging
import uuid
from pathlib import Path
from typing import Any, Protocol

from services.claude_code.server.app_tools import AppTools
from services.claude_code.server.command_guard import CommandGuard
from services.claude_code.server.command_log import CommandLog
from services.claude_code.server.event_shaping import EventShaping
from services.claude_code.server.task_board import TaskBoard
from services.claude_code.server.app_servers import AppServers
from services.claude_code.server.connector_servers import ConnectorServers
from services.claude_code.server.tagged_sink import TaggedSink
from services.claude_code.server.config import config
from services.claude_code.server.events import RESULT, SESSION, TEXT, USAGE, AgentEvent
from services.claude_code.server.tools_address_file import ToolsAddressFile
from services.claude_code.server.github_access import GithubAccess
from services.claude_code.server.mode import RunMode
from services.claude_code.server.model_endpoint import ModelEndpoint
from services.claude_code.server.outcome import MAX_TURNS, Outcome
from services.claude_code.server.persistent_session import PersistentSession
from services.claude_code.server.plan_mode import PlanMode
from services.claude_code.server.planning_rules import PlanningRules
from services.claude_code.server.question_gate import QuestionGate
from services.claude_code.server.project_map import ProjectMap
from services.claude_code.server.progress import ProgressLog
from services.claude_code.server.prompt_stream import PromptStream
from services.claude_code.server.prompt_suggestion import PromptSuggestion
from services.claude_code.server.turn_content import Content, TurnContent
from services.claude_code.server.running_usage import RunningUsage
from services.claude_code.server.session_grant import SessionGrant
from services.claude_code.server.session_store import BucketSessionStore
from services.claude_code.server.sessions import Session, Sessions
from services.claude_code.server.skill_commands import SkillCommands
from services.claude_code.server.stoppable_reply import StoppableReply
from services.claude_code.server.unattended import Unattended
from services.claude_code.server.working_style import WorkingStyle
from services.claude_code.server.wrap_up import WrapUp

logger = logging.getLogger(__name__)


class EventSink(Protocol):
    def emit(self, event: AgentEvent) -> None: ...


class ClaudeCodeAgent:
    """One run per call, no state between them."""

    def run(
        self,
        *,
        prompt: Content,
        cwd: Path,
        sink: EventSink | None = None,
        schema: dict[str, Any] | None = None,
        write: bool = False,
        interactive: bool = False,
        persistent: bool = False,
        agent_tools_url: str = '',
        agent_session: SessionGrant | None = None,
        model: ModelEndpoint | None = None,
        github: GithubAccess | None = None,
        working_style: str = WorkingStyle.DEFAULT,
        unattended: bool = False,
        turns: int | None = None,
        more_dirs: list[Path] | None = None,
    ) -> Outcome:
        """The agent's final answer, every step handed to `sink` as it
        happens. Raises `TimeoutError` if the run overruns; the SDK's
        own errors propagate for the handler to map.

        The log is always a sink — it is the service's own record of
        what it did, not something a caller opts into. Anything passed
        here is additional.

        `write` asks for the mode that may change `cwd`. It is a
        request, not a grant: the handler has already refused any path
        outside the throwaway trees, and the container has only those
        mounted writable.

        `interactive` keeps the session open to `POST /run/input` while
        it works: its id is the first event, and what arrives is passed
        to the agent as the owner speaking.

        `persistent` keeps it open after its reply, answering message after
        message like the CLI, until it has waited `config.idle_seconds` with
        nothing said or is told to end (`PersistentSession`). It implies
        `interactive`.

        `github` aims the run's `gh` at the ticket's repository; `gh` signs in as the developer with a token it
        fetches through `agent_tools_url`.

        `working_style` is how the developer wants the teammate to work with them (`WorkingStyle`), on the end of the
        system prompt. `unattended`, a chat no person reads as it works (`Unattended`): its agent asks nobody, and is
        told so in place of the working style.

        `agent_tools_url` gives the agent its app tools (`AppTools`), each
        an address under it. Without it the tools do not exist on the run.

        A chat session has the studio's skills (`SkillCommands`), and in a sandbox the language servers its plugin
        names, which the agent asks through the `LSP` tool and which start only when it first touches a file of
        theirs. Nothing reads the code before the agent does.

        `agent_session` is the session the run belongs to: carried on from
        the bucket when it has been started, and started under its id when it
        has not. Mirrored to the bucket as the run goes, so the next run
        carries it on in whatever sandbox it lands in.

        `model` sends the run's model requests through the model gate,
        with the run's grant, for a sandbox that holds no credential.

        `turns` is a step budget the caller sized to the job, as a review is to its pull request: never below the
        mode's own, never above its ceiling (`RunMode.with_turns`)."""
        mode = config.mode(write=write, chat=persistent).with_turns(turns)
        # The mode rides in the run id so every line of a run's log
        # says which hands it had. Reading that off the tool calls
        # means finding a denial, which is exactly what is missing
        # when a writing run went out as a reading one.
        sinks: list[EventSink] = [
            ProgressLog(f'{uuid.uuid4().hex[:8]}:{mode.name}'),
        ]
        if sink is not None:
            sinks.append(sink)
        return asyncio.run(
            self._run(
                prompt=prompt, cwd=cwd, sinks=sinks,
                schema=schema, mode=mode, interactive=interactive or persistent, persistent=persistent,
                agent_tools_url=agent_tools_url, agent_session=agent_session, model=model,
                github=github, working_style=working_style, unattended=unattended, more_dirs=more_dirs or [],
            ),
        )

    async def _run(
        self,
        *,
        prompt: Content,
        cwd: Path,
        sinks: list[EventSink],
        schema: dict[str, Any] | None,
        mode: RunMode,
        interactive: bool = False,
        persistent: bool = False,
        agent_tools_url: str = '',
        agent_session: SessionGrant | None = None,
        model: ModelEndpoint | None = None,
        github: GithubAccess | None = None,
        working_style: str = WorkingStyle.DEFAULT,
        unattended: bool = False,
        more_dirs: list[Path] | None = None,
    ) -> Outcome:
        from claude_agent_sdk import ClaudeAgentOptions, query

        session: Session | None = None
        stream: PromptStream | None = None
        if interactive:
            session = Session(asyncio.get_running_loop(), cwd=cwd)
            Sessions.add(session)
            stream = None if persistent else PromptStream(prompt, session)
            for sink in sinks:
                sink.emit(AgentEvent(SESSION, id=session.id))

        # Studio's tools, and the project's connectors and apps, are each asked of the backend: together, not one after
        # the other.
        outside = config.sandboxed and agent_tools_url
        tools, *loaded = await asyncio.gather(
            asyncio.to_thread(AppTools(agent_tools_url).load) if agent_tools_url else asyncio.sleep(0),
            *(
                asyncio.to_thread(kind(agent_tools_url).load) if outside else asyncio.sleep(0)
                for kind in (ConnectorServers, AppServers)
            ),
        )
        servers = [each for each in loaded if each]
        # A sandbox's commands are followed while they run; elsewhere the
        # shell is git's read-only verbs, which finish at once.
        log = CommandLog() if config.sandboxed and 'Bash' in mode.tools else None
        layout = await asyncio.to_thread(ProjectMap(cwd).section)
        kept = await asyncio.to_thread(BucketSessionStore.open, agent_session)
        if config.sandboxed and agent_tools_url:
            # `gh` asks the backend for a fresh token through the session's tools address on every run, so no token
            # is kept in the sandbox to age out.
            ToolsAddressFile().write(agent_tools_url)
        for each in servers:
            sinks = [TaggedSink(sink, each.tag) for sink in sinks]
        emit = self._emitter(sinks)
        # Only a persistent session has a developer there to answer a question, or approve a plan, inside its reply,
        # and only one a person reads.
        attended = persistent and session is not None and not unattended
        questions, plan = (session.questions, session.plan) if attended else (None, None)
        planning = PlanningRules(
            plan, [*(tools.read_only() if tools else ()), *(name for each in servers for name in each.read_only())]
        )
        gate = QuestionGate(questions, emit, plan=plan, planning=planning)
        options = ClaudeAgentOptions(
            # The same text first on every run of a project, so the prompt
            # cache holds it: the mode, then the layout.
            # The developer's working style last: it differs between people on the same project.
            system_prompt=(
                mode.system_prompt + layout + ''.join(each.prompt() for each in servers)
                + Unattended.prompt(unattended, working_style)
            ),
            allowed_tools=[
                *mode.tools,
                *(tools.allowed() if tools else ()),
                *(name for each in servers for name in each.allowed()),
            ],
            # Plan mode comes from `/plan` only, so the runner knows when it is planning.
            disallowed_tools=[PlanMode.ENTER_TOOL],
            mcp_servers={
                **({AppTools.SERVER: tools.server()} if tools else {}),
                **{name: server for each in servers for name, server in each.servers().items()},
            },
            # Not `dontAsk`, which refuses `AskUserQuestion` before the gate sees it: the gate refuses everything
            # else that is not allowed, as `dontAsk` did.
            permission_mode='default',
            can_use_tool=gate,
            cwd=str(cwd),
            # Folders it works in beside `cwd`, as the app a chat works on: inside them as inside `cwd`.
            add_dirs=[str(each) for each in more_dirs or []],
            max_turns=mode.max_turns,
            effort=mode.effort,
            include_partial_messages=True,
            max_buffer_size=config.MAX_MESSAGE_BYTES,
            env={
                **config.cli_env(model=model, effort=mode.effort), **dict(mode.env), **(github.env() if github else {}),
                # Only a persistent session has a developer to suggest the next message to.
                **(PromptSuggestion.ENV if persistent else {}),
            },
            extra_args=PromptSuggestion.FLAGS if persistent else {},
            # Any mode with the shell has it screened.
            **({'hooks': CommandGuard(log=log, also=planning.command_refusal).hooks()} if 'Bash' in mode.tools else {}),
            **(
                {'output_format': {'type': 'json_schema', 'schema': schema}}
                if schema else {}
            ),
            **(kept.options() if kept else {}),
            **({'settings': config.SANDBOX_SETTINGS} if config.sandboxed else {}),
            # A kept chat has every skill; a single reply has them when it is asked to run one.
            **(SkillCommands().options() if persistent or SkillCommands().runs_one(prompt) else {}),
        )
        follower = asyncio.create_task(log.follow(emit)) if log else None
        if persistent and session is not None:
            try:
                return await PersistentSession(options=options, prompt=prompt, session=session, emit=emit).run()
            finally:
                await self._close_run(follower=follower, log=log, sinks=sinks, session=session, kept=kept)
        try:
            return await asyncio.wait_for(
                StoppableReply.run(
                    self._answered(
                        query(prompt=stream or TurnContent.prompt(prompt), options=options), sinks, mode, options,
                        on_turn_end=stream.turn_ended if stream else None,
                    ),
                    session,
                ),
                timeout=config.timeout_seconds,
            )
        except asyncio.TimeoutError as exc:
            raise TimeoutError(
                f'run exceeded {config.timeout_seconds}s') from exc
        finally:
            await self._close_run(follower=follower, log=log, sinks=sinks, session=session, kept=kept)

    @classmethod
    async def _answered(cls, stream: Any, sinks: list[EventSink], mode: RunMode, options: Any, *, on_turn_end: Any) -> Outcome:
        """The run's outcome, carried on for the answer it owes when it ran out of steps first (`WrapUp`)."""
        from claude_agent_sdk import query

        # One task list for the run and its wrap-up, which carries the same session on.
        tasks = TaskBoard()
        outcome = await cls._consume(stream, sinks, mode, tasks, on_turn_end=on_turn_end)
        if on_turn_end is not None or not WrapUp.is_owed(outcome, options):
            return outcome
        logger.info('run asked for its answer after the %s ceiling', mode.name)
        after = await cls._consume(
            query(prompt=WrapUp.PROMPT, options=WrapUp.options(options, outcome.session_id)), sinks, mode, tasks,
        )
        return outcome.then(after)

    @classmethod
    async def _close_run(
        cls, *, follower: asyncio.Task | None, log: CommandLog | None, sinks: list[EventSink],
        session: Session | None, kept: BucketSessionStore | None,
    ) -> None:
        """Every step runs whatever the one before it did. A caller that
        has hung up must not cost the session its transcript, or leave it
        taking input that nothing will read."""
        if follower is not None:
            follower.cancel()
        if log is not None:
            try:
                log.close(cls._emitter(sinks, quiet=True))
            except Exception:
                logger.warning('could not send the last of the command output', exc_info=True)
        if session is not None:
            try:
                Sessions.remove(session)
            except Exception:
                logger.warning('could not close session %s', session.id, exc_info=True)
        if kept is not None:
            try:
                await kept.close()
            except Exception:
                logger.warning('could not keep the session', exc_info=True)

    @staticmethod
    def _emitter(sinks: list[EventSink], *, quiet: bool = False) -> Any:
        """`quiet` for a run that is ending: a sink whose caller has hung
        up is passed over, and the others still hear it."""
        def emit(event: AgentEvent) -> None:
            for sink in sinks:
                try:
                    sink.emit(event)
                except OSError:
                    if not quiet:
                        raise
        return emit

    @staticmethod
    async def _consume(
        stream: Any, sinks: list[EventSink], mode: RunMode, tasks: TaskBoard | None = None,
        on_turn_end: Any = None,
    ) -> Outcome:
        """Drain the run, emitting as it goes, and keep the answer —
        the agent's own summing-up when there is one, the joined prose
        otherwise.

        A run that spends its turn budget ends here rather than as an
        exception. The CLI reports it the way it reports any ending —
        a result message, which this loop has already read for its text
        and its bill — and only then exits non-zero. Letting that exit
        propagate threw away a result we were holding, and with it the
        usage for a run that had really cost money.
        """
        from claude_agent_sdk import ResultError

        said: list[str] = []
        so_far = RunningUsage()
        shaping = EventShaping(tasks or TaskBoard())
        final: str | None = None
        structured: Any = None
        usage: list = []
        cost_usd: float | None = None
        stopped: str | None = None
        session_id: str | None = None
        try:
            async for message in stream:
                if so_far.add(message):
                    for sink in sinks:
                        sink.emit(AgentEvent(USAGE, usage=so_far.entries()))
                for event in shaping.of(message):
                    for sink in sinks:
                        sink.emit(event)
                    if event.kind == TEXT:
                        said.append(event.detail['text'])
                    elif event.kind == RESULT:
                        if on_turn_end is not None:
                            on_turn_end()
                        final = event.detail.get('text') or final
                        structured = (
                            event.detail.get('structured') or structured
                        )
                        usage = event.detail.get('usage') or usage
                        cost_usd = event.detail.get('cost_usd', cost_usd)
        except ResultError as exc:
            # Branch on the SDK's own subtype rather than on the
            # message: it exists precisely so callers do not have to
            # match "Reached maximum number of turns (24)" and re-match
            # it when the number changes.
            if exc.subtype != 'error_max_turns':
                raise
            session_id = getattr(exc, 'session_id', None)
            logger.warning(
                'run stopped at the %s ceiling (%s turns)',
                mode.name, mode.max_turns,
            )
            stopped = MAX_TURNS

        return Outcome(
            text=final or '\n'.join(said),
            structured=structured,
            usage=usage,
            cost_usd=cost_usd,
            stopped=stopped,
            session_id=session_id,
        )
