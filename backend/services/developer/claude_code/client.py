"""`ClaudeCode` — the agent, run over a directory.

Handed a path and a prompt. It does not know where the directory came
from, whether anything is version-controlled, or that GitHub exists —
which is what keeps it usable for anything else that wants an agent
over a checkout.

Answers `None` on failure rather than raising, so a caller can fall
back instead of surfacing a stack trace to someone mid-conversation.

Meters the same way a provider does: pass a `usage_scope` and the run
is recorded against it, exactly as `provider.generate` records a chat
call. No scope means an unbilled run, which is the honest default for
a caller that has nobody to bill.

Given a `ModelAccess`, it meters nothing itself: the run's model
requests go through a gate that counts every token, and closing the
run's grant is what bills them. That is how a sandbox runs, where the
agent may start anything and the sidecar's own count would miss it. A
gated run is billed even with no scope, to the sandbox's project: every
token through the gate is someone's.
"""

from __future__ import annotations

import logging
from contextlib import contextmanager
from pathlib import Path
from typing import TYPE_CHECKING, Any, Callable, Iterator

from services.developer.claude_code.prompts import FindPrompt
from services.developer.claude_code.transport import SidecarTransport

if TYPE_CHECKING:
    from services.developer.claude_code.inbox import SessionInbox
    from services.developer.claude_code.model_access import ModelAccess, ModelLease
    from services.developer.sessions import AgentSession
    from services.developer.claude_code.github_access import GithubAccess
    from apps.ai.framework.models.usage_scope import UsageScope

__all__ = ['ClaudeCode']

#: What `_model` yields when a gated run could not be given a way to the
#: model: the run is not started, and answers as a sidecar that is down does.
NO_MODEL = object()

logger = logging.getLogger(__name__)


class ClaudeCode:
    def __init__(
        self,
        transport: SidecarTransport | None = None,
        *,
        model_access: 'ModelAccess | None' = None,
    ) -> None:
        self._transport = transport or SidecarTransport()
        self._model_access = model_access

    def find(
        self,
        *,
        cwd: Path,
        what: str,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
    ) -> str | None:
        """Look something up in the code."""
        return self.ask(
            cwd=cwd, prompt=FindPrompt.build(what),
            usage_scope=usage_scope, usage_kind=usage_kind,
        )

    def watch_find(
        self,
        *,
        cwd: Path,
        what: str,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
    ) -> Iterator[dict[str, Any]]:
        """The same question as `find`, answered in the open — one
        event per step, ending in a `done` event."""
        yield from self.watch(
            cwd=cwd, prompt=FindPrompt.build(what),
            usage_scope=usage_scope, usage_kind=usage_kind,
        )

    def ask(
        self,
        *,
        cwd: Path,
        prompt: str,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
    ) -> str | None:
        """Run an instruction and wait for the whole answer."""
        with self._model(usage_scope, usage_kind) as model:
            if model is NO_MODEL:
                return None
            payload = self._transport.run(cwd=cwd, prompt=prompt, model=model)
        if payload is None:
            return None
        self._record(payload, usage_scope, usage_kind)
        text = payload.get('text')
        return text if isinstance(text, str) and text.strip() else None

    def ask_json(
        self,
        *,
        cwd: Path,
        prompt: str,
        schema: dict[str, Any],
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
    ) -> Any | None:
        """The same, answered as JSON matching `schema`.

        Claude Code validates against the schema itself, so what comes
        back is either the right shape or nothing — never half-parsed
        prose someone has to salvage."""
        with self._model(usage_scope, usage_kind) as model:
            if model is NO_MODEL:
                return None
            payload = self._transport.run(
                cwd=cwd, prompt=prompt, schema=schema, model=model,
            )
        if payload is None:
            return None
        self._record(payload, usage_scope, usage_kind)
        return payload.get('structured')

    def watch_json(
        self,
        *,
        cwd: Path,
        prompt: str,
        schema: dict[str, Any],
        on_event: 'Callable[[dict[str, Any]], None] | None' = None,
        write: bool = False,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
        session: 'AgentSession | None' = None,
        turns: int | None = None,
    ) -> Any | None:
        """`ask_json`, watched.

        `turns` is a step budget sized to the job (see `watch`).

        The same validated answer, with every step on the way handed
        to `on_event` as it happens. A review is minutes of reading
        and a caller that only gets the answer has nothing to show for
        that time but a spinner — which cannot say whether the
        reviewer has opened the file you were worried about.

        The `done` event is consumed rather than passed on, for the
        same reason it is everywhere else: whoever is following a run
        stops at the first one they see, and the agent finishing is a
        step in the caller's work rather than the end of it.
        """
        structured = None
        for event in self.watch(
            cwd=cwd, prompt=prompt, schema=schema, write=write,
            usage_scope=usage_scope, usage_kind=usage_kind, session=session, turns=turns,
        ):
            if event.get('kind') == 'done':
                structured = event.get('structured')
                continue
            if on_event is not None:
                on_event(event)
        return structured

    def watch(
        self,
        *,
        cwd: Path,
        prompt: str,
        schema: dict[str, Any] | None = None,
        write: bool = False,
        usage_scope: 'UsageScope | None' = None,
        usage_kind: str = '',
        inbox: 'SessionInbox | None' = None,
        agent_tools_url: str = '',
        session: 'AgentSession | None' = None,
        persistent: bool = False,
        github: 'GithubAccess | None' = None,
        working_style: str = '',
        unattended: bool = False,
        turns: int | None = None,
        more_dirs: tuple[Path, ...] = (),
    ) -> Iterator[dict[str, Any]]:
        """The same run, as it happens — one event per step, ending
        with a `done` event carrying what `ask` would have returned.

        `write` asks for an agent that may change `cwd`, which the
        sidecar grants only over a throwaway worktree. Off by default,
        and deliberately the only way in: everything else this client
        offers reads, and a reader that could be handed a pen by
        forgetting an argument is not one.

        Settled exactly once, on the `done` line. The sidecar also
        streams the CLI's own `result` event, which carries the same
        usage, and settling on both billed every watched run twice.
        The `result` is held rather than ignored: a stream that dies
        between the two still cost real money, and it is the only
        record of that left.

        `inbox`, when given, keeps the session open to what somebody
        says to it while it works.

        `agent_tools_url`, when given, is where the agent's app tools each
        have an address (the CI report, the pull request, the QA checklist,
        the review): it has the tools only then.

        `session` is the one the teammate keeps on the ticket: the run carries
        it on when it has been started before, and starts it otherwise.

        `github` signs the session's `gh` command in as the developer.

        `working_style` is how the developer wants the teammate to work with them, set in the session's system prompt.
        `unattended`, a chat no person reads as it works: its agent asks nobody and decides itself.

        `more_dirs` are folders beside `cwd` the agent works in too, as the app a chat works on: throwaway trees, as
        `cwd` must be to be written.

        `turns` asks for a step budget sized to the job, as a review's is to its pull request. The sidecar bounds it:
        never below the run's own, never above its ceiling.

        `persistent` (with an `inbox`) answers message after message, like
        the CLI. Each reply is billed as it ends, on its `reply_end` event;
        the running total then counts the next reply only, so a session cut
        short bills the reply it was in, and its `done` bills nothing more.

        A run that never reaches either is still billed: the sidecar
        sends a running total (`usage`) as the run goes, and whatever it
        had reached is settled when the stream ends without a result —
        somebody pressed Stop and the container went, or the connection
        dropped. Settled in a `finally`, so it happens however the stream
        ends. The running totals are not passed on: they are for this."""
        pending: dict[str, Any] | None = None
        running: dict[str, Any] | None = None
        settled = False
        replied = False
        try:
            with self._model(usage_scope, usage_kind) as model:
                if model is NO_MODEL:
                    return
                for event in self._transport.stream(
                    cwd=cwd, prompt=prompt, schema=schema, write=write, inbox=inbox, agent_tools_url=agent_tools_url,
                    agent_session=session.handoff() if session is not None else None,
                    model=model, persistent=persistent, github=github, working_style=working_style,
                    unattended=unattended, turns=turns, more_dirs=more_dirs,
                ):
                    kind = event.get('kind')
                    if kind == 'usage':
                        running = event
                        continue
                    if kind == 'reply_end':
                        self._record(event, usage_scope, usage_kind)
                        if model is not None:
                            # A gated session pays for each reply as it ends, from what the gate counted.
                            self._model_access.settle(model)
                        pending = running = None
                        replied = True
                    elif kind == 'result':
                        pending = event
                    elif kind == 'done' and replied:
                        # Every finished reply is paid for; only one cut short is left.
                        if pending or running:
                            self._record(pending or running, usage_scope, usage_kind)
                        settled = True
                        pending = None
                    elif kind == 'done':
                        # A `done` that says what it cost is the bill. One that
                        # does not (the sidecar failed) falls back to the
                        # result, then to how far the run got.
                        billed = event if event.get('usage') else (pending or running or event)
                        self._record(billed, usage_scope, usage_kind)
                        settled = True
                        pending = None
                    yield event
        finally:
            if not settled:
                self._settle_cut_short(pending or running, usage_scope, usage_kind)

    @contextmanager
    def _model(self, scope: 'UsageScope | None', kind: str) -> Iterator[Any]:
        """A gated run's lease on the model, open for as long as the run
        is: none, when the sidecar holds its own credential."""
        if self._model_access is None:
            yield None
            return
        try:
            lease = self._model_access.open(scope=scope, kind=kind)
        except Exception:
            # Nothing to close, and no run can reach the model without it.
            logger.exception('claude code: could not open a way to the model, so the run did not start')
            yield NO_MODEL
            return
        try:
            yield lease
        finally:
            self._model_access.close(lease)

    # ── metering ───────────────────────────────────────────────────

    def _settle_cut_short(
        self, last: dict[str, Any] | None, scope: 'UsageScope | None', kind: str,
    ) -> None:
        """Bill a run that ended before its result, for what it used.

        Never raises: this runs on the way out of a stream that is
        already failing, and a billing error must not replace the reason
        it failed."""
        if last is None:
            return
        logger.info('claude code: run ended before its result — billing what it had used')
        try:
            self._record(last, scope, kind)
        except Exception:
            logger.exception('claude code: could not bill a run that was cut short')

    def _record(
        self,
        payload: dict[str, Any],
        scope: 'UsageScope | None',
        kind: str,
    ) -> None:
        """Write down what the run consumed and pay for it.

        One settlement per model, because a run is not one model: the
        main one reads the change and cheaper ones answer subagent
        calls, at different rates. Billing the whole run against a
        single name charges every token at that model's rate — and
        which name you pick decides whether that over- or
        under-charges. Settling each separately is also what lets the
        existing conversion do its job unchanged: it prices one
        model's tokens, which is the only thing it was ever asked to
        do.

        `UsageSettlement` owns the row and the debit. This only has to
        find the numbers, which the sidecar is the one thing able to
        report.
        """
        # Ahead of the scope check: a run with nothing to bill to was
        # still cut short, and that is worth saying either way.
        self._note_truncation(payload)
        if scope is None or self._model_access is not None:
            # A gated run is billed from what the gate counted, when its
            # grant closes. Settling the sidecar's figure too bills it twice.
            return
        from apps.ai.framework.models import AgentUsage

        for entry in self._entries(payload):
            AgentUsage().settle(entry, scope, kind)

    @staticmethod
    def _note_truncation(payload: dict[str, Any]) -> None:
        """Say when a run was cut short, because nothing else will.

        A run that spends its turn budget answers `ok` and carries a
        real bill, so it meters correctly and reads, from here, exactly
        like a run that finished — `ask_json` simply returns `None`,
        which is the same thing it returns when the sidecar is down.
        The two want different responses, and only the log can tell
        them apart.
        """
        stopped = payload.get('stopped')
        if stopped:
            logger.warning(
                'claude code: run stopped early (%s) — the answer is '
                'partial and any schema output is missing', stopped,
            )

    @staticmethod
    def _entries(payload: dict[str, Any]) -> list[dict[str, Any]]:
        """The run's per-model usage, or nothing with a word about it.

        Loud when empty: an older sidecar reports no usage at all, and
        silence here is spend nobody can see.
        """
        usage = payload.get('usage')
        if isinstance(usage, list) and usage:
            return [e for e in usage if isinstance(e, dict)]
        logger.warning('claude code: no usage reported — run not billed')
        return []
