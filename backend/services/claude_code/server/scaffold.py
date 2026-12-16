"""Running `blacksmith init` inside the workspace.

The one thing this container does that has no model in it. A road map
gives an apprentice a repository of their own and the CLI writes what
goes in it — no agent, no prompt, no tokens spent. It lives here
because this is the container with Node, and the CLI is an npm
package.

Everything about the invocation is an argument rather than a prompt:
`blacksmith init` asks for whatever it was not told, and a job that
blocks on a prompt is a job that hangs until its timeout. The caller
sends an argv list and we run it with `shell=False`, so a project name
carrying a semicolon stays a bad name rather than becoming a command.

The output goes out line by line rather than being handed back at the
end. This takes minutes on a cold npm cache, and somebody is watching
it: a console that fills is the difference between a slow job and a
stuck one.
"""

from __future__ import annotations

import logging
import selectors
import subprocess
import time
from collections.abc import Iterator
from dataclasses import dataclass
from pathlib import Path

logger = logging.getLogger(__name__)

__all__ = ['ScaffoldOutcome', 'ScaffoldLine', 'run_scaffold']

#: Generous: the CLI writes a tree and may install nothing, but a cold
#: npm cache on a fresh container is slow the first time, and so is the
#: first Java a Spring scaffold has mise install.
TIMEOUT_SECONDS = 1200

#: Runs the CLI with Java on its PATH, installed if it is not yet: it
#: refuses to write a Spring backend without 17 or newer.
WITH_JAVA = ['mise', 'exec', 'java@21', '--']

#: Only the CLI. The endpoint takes an argv list, and a list whose
#: first word is anything else is a request to run an arbitrary
#: program on our infrastructure.
ALLOWED_PROGRAM = 'blacksmith'

#: One line of console output can be long — an npm path, a stack. Long
#: enough to be useless on a screen, so it is cut here rather than
#: carried across two hops and a socket.
MAX_LINE = 2_000

#: How long to wait on a silent pipe before looking at the clock.
POLL_SECONDS = 5


@dataclass(frozen=True)
class ScaffoldOutcome:
    ok: bool
    reason: str = ''


@dataclass(frozen=True)
class ScaffoldLine:
    """One line the CLI printed."""

    text: str


def run_scaffold(
    *, cwd: Path, argv: list[str],
) -> Iterator[ScaffoldLine | ScaffoldOutcome]:
    """Run the CLI, yielding each line, then exactly one outcome.

    A generator so the caller can forward lines as they arrive. The
    outcome is always last, so a consumer can stop reading when it
    sees one.
    """
    if not argv or argv[0] != ALLOWED_PROGRAM:
        yield ScaffoldOutcome(ok=False, reason='program_not_allowed')
        return

    cwd.mkdir(parents=True, exist_ok=True)
    try:
        process = subprocess.Popen(
            [*WITH_JAVA, *argv] if 'spring' in argv else argv,
            cwd=cwd,
            stdout=subprocess.PIPE,
            # Both streams into one pipe, in the order they were
            # written: a reader watching a console wants the warning
            # where it actually happened, not in a separate pile.
            stderr=subprocess.STDOUT,
            text=True,
            bufsize=1,
            # No shell, and no inherited stdin: a prompt the CLI asks
            # anyway then fails immediately instead of waiting on a
            # terminal nobody is sitting at.
            shell=False,
            stdin=subprocess.DEVNULL,
        )
    except FileNotFoundError:
        logger.exception('scaffold: the CLI is not installed')
        yield ScaffoldOutcome(ok=False, reason='cli_missing')
        return

    deadline = time.monotonic() + TIMEOUT_SECONDS
    try:
        yield from _lines(process, deadline)
        if time.monotonic() > deadline:
            raise subprocess.TimeoutExpired(argv, TIMEOUT_SECONDS)
        code = process.wait(timeout=max(1, int(deadline - time.monotonic())))
    except subprocess.TimeoutExpired:
        logger.warning('scaffold: timed out after %ss', TIMEOUT_SECONDS)
        _end(process)
        yield ScaffoldOutcome(ok=False, reason='timed_out')
        return
    finally:
        if process.stdout is not None:
            process.stdout.close()

    if code != 0:
        logger.warning('scaffold: exited %s', code)
        yield ScaffoldOutcome(ok=False, reason='cli_failed')
        return
    yield ScaffoldOutcome(ok=True)


def _lines(
    process: subprocess.Popen, deadline: float,
) -> Iterator[ScaffoldLine]:
    """Each line as it is printed, and nothing past the deadline.

    The timeout has to be enforced here rather than only on `wait()`.
    A plain `for line in stdout` blocks until the pipe closes, so a CLI
    that stalls with its pipe open — waiting on a registry, on a child
    that never exits — would hang this generator, the handler thread
    and the caller's connection, and `wait()` would never be reached to
    notice. Waiting for the pipe to become readable instead means the
    clock is checked whether or not anything is being printed.
    """
    if process.stdout is None:
        return
    selector = selectors.DefaultSelector()
    selector.register(process.stdout, selectors.EVENT_READ)
    try:
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                return
            if not selector.select(timeout=min(remaining, POLL_SECONDS)):
                # Nothing printed. Either it is still working or it has
                # gone; only the exit status tells them apart.
                if process.poll() is not None:
                    return
                continue
            raw = process.stdout.readline()
            if not raw:
                return
            text = raw.rstrip('\n')[:MAX_LINE]
            if text:
                yield ScaffoldLine(text=text)
    finally:
        selector.close()


def _end(process: subprocess.Popen) -> None:
    """Kill it and reap it. A killed child that is never waited on is
    a zombie, and this container is long-lived."""
    process.kill()
    try:
        process.wait(timeout=10)
    except subprocess.TimeoutExpired:
        logger.warning('scaffold: the CLI did not die when asked')
