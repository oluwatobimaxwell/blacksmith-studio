"""`CommandLog` — a sandboxed command's output, read while it is still running."""
from __future__ import annotations

import asyncio
import codecs
import re
import shlex
import shutil
import tempfile
import uuid
from pathlib import Path
from typing import Callable

from services.claude_code.server.events import TOOL_OUTPUT, AgentEvent

__all__ = ['CommandLog']

#: Often enough that a test run reads as live, rarely enough to cost nothing.
POLL_SECONDS = 0.5

#: The most one read sends, so a command that floods its output still
#: arrives as a stream of pieces rather than one enormous event.
MAX_CHUNK_BYTES = 64 * 1024

_UNSAFE = re.compile(r'[^A-Za-z0-9_-]')


class CommandLog:
    """The SDK hands a command's output back only once it finishes, and a
    test suite can run for minutes. So each command is wrapped to copy
    what it writes into a file of its own, named after the tool call, and
    this reads those files as they grow. The agent sees its output exactly
    as before: `tee` passes stdout and stderr through unchanged.

    One directory per run, removed at the end, so a second run in the
    same container starts from nothing."""

    def __init__(self, root: Path | None = None) -> None:
        self._dir = (root or Path(tempfile.gettempdir()) / 'agent-commands') / uuid.uuid4().hex
        self._dir.mkdir(parents=True, exist_ok=True)
        self._read: dict[str, int] = {}
        #: One per file, so a character split between two reads arrives whole.
        self._decoders: dict[str, codecs.IncrementalDecoder] = {}

    def wrap(self, command: str, tool_id: str) -> str:
        """`command`, with its output also written to its file.

        Handed to `eval` as one quoted word rather than pasted between the
        braces, so nothing in it can reach the wrapper: a trailing comment,
        a heredoc, a last line ending in `\\`, or nothing but a comment. It
        still runs in this shell, so a `cd` or an `export` lasts, and its
        exit status is the wrapper's."""
        path = shlex.quote(str(self._path_for(tool_id)))
        return f'{{ eval {shlex.quote(command)}; }} > >(tee -a {path}) 2> >(tee -a {path} >&2)'

    async def follow(self, emit: Callable[[AgentEvent], None]) -> None:
        """Send what every command has written since the last look, until
        cancelled."""
        while True:
            self.read(emit)
            await asyncio.sleep(POLL_SECONDS)

    def read(self, emit: Callable[[AgentEvent], None]) -> None:
        """One piece from each file that has grown."""
        for path in sorted(self._dir.glob('*.log')):
            self._send_piece(path, emit)

    def close(self, emit: Callable[[AgentEvent], None]) -> None:
        """Send everything that is left, still in pieces, and remove the
        files. The end of a command's output is what says how it went."""
        try:
            for path in sorted(self._dir.glob('*.log')):
                while self._send_piece(path, emit):
                    pass
                self._send_text(path, self._decoder_for(path).decode(b'', final=True), emit)
        finally:
            shutil.rmtree(self._dir, ignore_errors=True)

    def _send_piece(self, path: Path, emit: Callable[[AgentEvent], None]) -> bool:
        """The next piece of `path`, if it has one."""
        done = self._read.get(path.name, 0)
        if path.stat().st_size <= done:
            return False
        with path.open('rb') as file:
            file.seek(done)
            chunk = file.read(MAX_CHUNK_BYTES)
        if not chunk:
            return False
        self._read[path.name] = done + len(chunk)
        self._send_text(path, self._decoder_for(path).decode(chunk), emit)
        return True

    @staticmethod
    def _send_text(path: Path, text: str, emit: Callable[[AgentEvent], None]) -> None:
        if text:
            emit(AgentEvent(TOOL_OUTPUT, id=path.stem, text=text))

    def _decoder_for(self, path: Path) -> codecs.IncrementalDecoder:
        if path.name not in self._decoders:
            self._decoders[path.name] = codecs.getincrementaldecoder('utf-8')('replace')
        return self._decoders[path.name]

    def _path_for(self, tool_id: str) -> Path:
        return self._dir / f"{_UNSAFE.sub('', tool_id)[:100] or 'command'}.log"
