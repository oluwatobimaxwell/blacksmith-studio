"""Fixtures for sandbox tests, plus a stand-in for a container."""

from __future__ import annotations

from typing import Any

from apps.sprints.models import Task
from apps.sprints.services.__tests__._factories import (
    seed_project,
    seed_sprint,
    seed_user,
)


def seed_task(code: str = 'ATL-7') -> Task:
    user = seed_user()
    project = seed_project(user)
    sprint = seed_sprint(project)
    return Task.objects.create(
        sprint=sprint, title='Add the reviews endpoint', code=code,
    )


def project_owner(task: Task) -> Any:
    """The ticket's project's owner, who may manage it."""
    return task.sprint.project.user


def open_task_grant(actor: Any = None):
    """A ticket's sandbox, ready, with its git grant open, acting for `actor` when one is given: what an agent's tools
    are reached with."""
    from apps.sandboxes.enums import SandboxState
    from apps.sandboxes.models import Sandbox
    from apps.sandboxes.services.git_gate import GitGrants

    task = seed_task()
    sandbox = Sandbox.objects.create(project=task.sprint.project, task=task, state=SandboxState.READY)
    return GitGrants().open(sandbox=sandbox, branch='feat/x', actor=actor(task) if callable(actor) else actor)


class FakeBox:
    """Stands in for `AgentSandbox`. Records what happened to it."""

    def __init__(self, *, container_id: str = 'c1') -> None:
        self.handle = type(
            'Handle', (),
            {'id': container_id, 'endpoint': f'http://bsx:{8766}'},
        )()
        self.image = 'claude-code:test'
        self.discarded = 0
        self.head = 'basesha'
        #: Each branch as git last saw it on GitHub.
        self.remote_heads: dict[str, str] = {}

    def head_sha(self) -> str:
        return self.head

    def has_pushed(self, branch: str) -> bool:
        return self.remote_heads.get(branch) == self.head

    def system(self):
        from services.developer.container import ContainerSystem

        return ContainerSystem(os_name='Debian GNU/Linux 12 (bookworm)', kernel='6.10.14-linuxkit', arch='aarch64')

    def discard(self) -> None:
        self.discarded += 1

    def suspend(self) -> None:
        self.suspended = getattr(self, 'suspended', 0) + 1

    def default_branch(self) -> str:
        return 'main'

    def start_on(self, branch: str) -> None:
        self.started_on = branch

    def install_dependencies(self, on_progress=None) -> int:
        self.dependencies_installed = getattr(self, 'dependencies_installed', 0) + 1
        return 1

    def provide_toolchains(self, on_progress=None) -> list[str]:
        self.toolchains_provided = getattr(self, 'toolchains_provided', 0) + 1
        return []

    def use_remote(self, url: str) -> None:
        self.remote = url

    def sign_as(self, author: str, email: str) -> None:
        self.signed = (author, email)

    def work_on(self, branch: str) -> None:
        self.working_on = branch

    def abandon_unfinished_merge(self) -> bool:
        self.abandoned_merge = True
        return False

    def fetch_all(self) -> None:
        self.fetched = getattr(self, 'fetched', 0) + 1


class FakeHandle:
    """A container the engine found, with its labels."""

    def __init__(self, container_id: str, sandbox_id: str = '') -> None:
        self.id = container_id
        self.name = f'bsx-{sandbox_id}'
        self._sandbox_id = sandbox_id

    def label(self, _name: str) -> str:
        return self._sandbox_id


class FakeArchiveBucket:
    """Stands in for `ArchiveBucket`. Records what it was asked."""

    def __init__(self) -> None:
        self.completed: list[tuple[str, list[str]]] = []
        self.aborted: list[str] = []
        self.deleted: list[str] = []

    def begin(self, key: str) -> str:
        return 'upload-1'

    def part_urls(self, key: str, upload_id: str, count: int) -> list[str]:
        return [f'https://bucket/{key}?part={number}' for number in range(1, count + 1)]

    def complete(self, key: str, upload_id: str, etags: list[str]) -> None:
        self.completed.append((key, etags))

    def abort(self, key: str, upload_id: str) -> None:
        self.aborted.append(key)

    def read_url(self, key: str) -> str:
        return f'https://bucket/{key}'

    def delete(self, key: str) -> None:
        self.deleted.append(key)


class FakeEngine:
    moves_disks = True

    def __init__(self, standing: list[Any] | None = None, *, disks: dict[str, int] | None = None) -> None:
        self.standing = standing or []
        self.removed: list[str] = []
        self.disks_standing = disks or {}
        self.removed_disks: list[str] = []
        self.restored: list[str] = []
        #: What `archive_disk` raises, if anything.
        self.archive_fails: Exception | None = None
        #: What `restore_disk` raises, if anything.
        self.restore_fails: Exception | None = None

    def find(self, _label: str, _value: str) -> list[Any]:
        return list(self.standing)

    def remove(self, handle: Any) -> None:
        self.removed.append(handle.id)

    def run_in(self, handle: Any, argv: list[str], *, timeout: int = 600) -> tuple[int, str]:
        return 0, ''

    def disks(self, *, sized: bool = True) -> dict[str, int]:
        self.sized_reads = getattr(self, 'sized_reads', 0) + sized
        return {ref: size if sized else 0 for ref, size in self.disks_standing.items()}

    def archive_disk(self, ref_id: str, *, part_urls: list[str], key: bytes, part_bytes: int) -> list[str]:
        if self.archive_fails:
            raise self.archive_fails
        self.archived = (ref_id, len(part_urls), key, part_bytes)
        return ['"etag-1"']

    def restore_disk(self, ref_id: str, *, url: str, key: bytes) -> None:
        if self.restore_fails:
            raise self.restore_fails
        self.restored.append(ref_id)

    def remove_disk(self, ref_id: str) -> None:
        self.removed_disks.append(ref_id)
