"""`ContainerSystem` — the operating system a container runs."""

from __future__ import annotations

from dataclasses import dataclass

__all__ = ['SYSTEM_ARGV', 'ContainerSystem']

#: One line each: the distribution's own name for itself, the kernel, the
#: processor architecture.
SYSTEM_ARGV = ['sh', '-c', '. /etc/os-release 2>/dev/null; echo "$PRETTY_NAME"; uname -r; uname -m']


@dataclass(frozen=True)
class ContainerSystem:
    os_name: str = ''
    kernel: str = ''
    arch: str = ''

    @classmethod
    def from_output(cls, output: str) -> 'ContainerSystem':
        lines = [line.strip() for line in output.splitlines()] + ['', '', '']
        return cls(os_name=lines[0][:120], kernel=lines[1][:120], arch=lines[2][:32])
