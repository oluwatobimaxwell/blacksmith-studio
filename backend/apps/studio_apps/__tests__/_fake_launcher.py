"""`FakeLauncher` — the launcher, for tests: starts nothing and remembers what it was asked."""

from __future__ import annotations

from typing import Any

from services.developer.container import ContainerError, ContainerHandle


class FakeLauncher:
    def __init__(self, *, fails: bool = False) -> None:
        self.fails = fails
        self.created: list[Any] = []
        self.removed: list[str] = []
        self.standing: list[ContainerHandle] = []

    def create(self, spec: Any) -> ContainerHandle:
        if self.fails:
            raise ContainerError('no room')
        self.created.append(spec)
        handle = ContainerHandle(
            id=f'c{len(self.created)}', name=f'bsx-{spec.name}', endpoint=f'http://bsx-{spec.name}:8766'
        )
        self.standing = [handle]
        return handle

    def find(self, _label: str, _value: str) -> list[ContainerHandle]:
        return list(self.standing)

    def remove(self, handle: ContainerHandle) -> None:
        self.removed.append(handle.id)
        self.standing = [each for each in self.standing if each.id != handle.id]
