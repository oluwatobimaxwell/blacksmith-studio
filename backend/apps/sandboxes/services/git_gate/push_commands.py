"""`PushCommands` — the refs a `git push` asks to change."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Callable

__all__ = ['PushCommand', 'PushCommands', 'PushList', 'PushRefused']

ZERO = '0' * 40
#: Longest pkt-line git allows, header included.
MAX_PKT = 65520


class PushRefused(Exception):
    """The push asks for something its grant does not allow. The
    message is what the person watching the run sees."""

    def __init__(self, message: str, *, commands: 'list[PushCommand] | None' = None, sideband: bool = False) -> None:
        super().__init__(message)
        #: Set once the push was read, so the refusal can be told to git
        #: in its own protocol rather than as a dropped connection.
        self.commands = commands or []
        self.sideband = sideband

    def as_git_reply(self) -> bytes | None:
        """The refusal as git reads a push result, or None when the push
        could not be read at all."""
        if not self.commands:
            return None
        if self.sideband:
            return _pkt(b'\x03' + f'{self}\n'.encode()) + b'0000'
        lines = [_pkt(b'unpack ok\n')]
        lines += [_pkt(f'ng {command.ref} {self}\n'.encode()) for command in self.commands]
        return b''.join(lines) + b'0000'


def _pkt(data: bytes) -> bytes:
    return f'{len(data) + 4:04x}'.encode() + data


@dataclass(frozen=True)
class PushCommand:
    old: str
    new: str
    ref: str

    @property
    def deletes(self) -> bool:
        return self.new == ZERO


class PushCommands:
    """Reads the command list at the head of a `git-receive-pack` body.

    A push body is pkt-lines: one `<old> <new> <ref>` per ref, the
    first carrying capabilities after a NUL, then a flush (`0000`),
    then the pack. Only the command list decides what the push does to
    the repository; the pack is objects, and is passed on untouched.

    Read from the front of the stream and stopped at the flush, so the
    gate checks the commands without holding the pack in memory.
    """

    @classmethod
    def read(cls, read: Callable[[int], bytes]) -> tuple['PushList', bytes]:
        """The commands, and every byte read to find them, which must be
        sent on first."""
        consumed = bytearray()
        commands: list[PushCommand] = []
        caps = b''

        def take(size: int) -> bytes:
            chunk = b''
            while len(chunk) < size:
                more = read(size - len(chunk))
                if not more:
                    raise PushRefused('The push ended before it said what it would change.')
                chunk += more
            consumed.extend(chunk)
            return chunk

        while True:
            header = take(4)
            try:
                length = int(header, 16)
            except ValueError as exc:
                raise PushRefused('The push could not be read.') from exc
            if length == 0:
                return PushList(commands, sideband=b'side-band' in caps), bytes(consumed)
            if length < 4 or length > MAX_PKT:
                raise PushRefused('The push could not be read.')
            raw = take(length - 4)
            if not commands and b'\0' in raw:
                caps = raw.split(b'\0', 1)[1]
            line = raw.split(b'\0', 1)[0].rstrip(b'\n').decode('utf-8', errors='replace')
            if line.startswith('shallow '):
                continue
            parts = line.split(' ')
            if len(parts) != 3:
                raise PushRefused('The push could not be read.')
            commands.append(PushCommand(old=parts[0], new=parts[1], ref=parts[2]))


class PushList(list):
    """The commands, and whether git asked for its progress side-band,
    which decides how a refusal is written back."""

    def __init__(self, commands: list[PushCommand], *, sideband: bool = False) -> None:
        super().__init__(commands)
        self.sideband = sideband
