"""`PushPolicy` — which branches a chat's run may push and delete."""

from __future__ import annotations

from typing import TYPE_CHECKING

from apps.sandboxes.services.git_gate.push_commands import PushList, PushRefused
from apps.sandboxes.services.git_gate.repo_branches import RepoBranches

if TYPE_CHECKING:
    from apps.sandboxes.models import GitGrant

__all__ = ['PushPolicy']

HEADS = 'refs/heads/'


class PushPolicy:
    """A run may push any branch but the repository's default, the chat's base and those GitHub protects, and
    delete only a branch its sandbox pushed, never its own. Tags and other refs are not for a run to change."""

    def check(self, commands: PushList, *, grant: 'GitGrant', branches: RepoBranches) -> None:
        if not commands:
            raise PushRefused('The push did not say what it would change.')
        if not grant.branch:
            self._refuse('This grant can read the repository but push nothing.', commands)
        pushed = set(grant.sandbox.pushed_branches)
        for command in commands:
            if not command.ref.startswith(HEADS):
                self._refuse(f'Only branches may be pushed from this run, not {command.ref}.', commands)
            name = command.ref.removeprefix(HEADS)
            if name != grant.branch and (name in self._kept(grant, branches) or branches.is_protected(name)):
                self._refuse(f'{name} is kept from this run: push the work to a branch of its own.', commands)
            if command.deletes and (name == grant.branch or name not in pushed):
                self._refuse(f'{name} was not pushed from this chat, so it cannot be deleted from it.', commands)

    @staticmethod
    def remember(commands: PushList, *, grant: 'GitGrant') -> None:
        """Keeps which branches the sandbox has pushed, so it may delete them later."""
        sandbox = grant.sandbox
        pushed = set(sandbox.pushed_branches)
        for command in commands:
            name = command.ref.removeprefix(HEADS)
            if command.deletes:
                pushed.discard(name)
            else:
                pushed.add(name)
        sandbox.pushed_branches = sorted(pushed)
        sandbox.save(update_fields=['pushed_branches'])

    @staticmethod
    def _kept(grant: 'GitGrant', branches: RepoBranches) -> set[str]:
        session = grant.sandbox.session
        return {branches.default(), *([session.base_branch] if session and session.base_branch else [])}

    @staticmethod
    def _refuse(message: str, commands: PushList) -> None:
        raise PushRefused(message, commands=list(commands), sideband=commands.sideband)
