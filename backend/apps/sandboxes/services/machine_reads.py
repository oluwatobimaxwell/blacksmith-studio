"""`MachineReads` — asking the worker to read a ticket's or a project session's sandbox again, once however many pages ask."""

from __future__ import annotations

from datetime import timedelta
from typing import Any

from django.core.cache import cache
from django.utils import timezone
from django.utils.dateparse import parse_datetime


__all__ = ['MachineReads']

#: What was read is read again when a page asks for it and it is older than this.
FRESH_FOR = timedelta(seconds=30)
#: How long after an edit its tree is read, so the edits of one burst are read once.
AFTER_EDIT_SECONDS = 5


class MachineReads:
    """One read takes everything the studio shows of a sandbox: where it stands against GitHub, and its tree. Only
    the worker holding the Docker API can reach a sandbox, so pages are answered from the last read and ask for the
    next one when it is missing or old."""

    def ask(self, subject: Any, checked_at: str | None) -> None:
        """Queue a read of the ticket's or the session's sandbox when what is known is missing or older than
        `FRESH_FOR`: once while one is on its way."""
        from apps.sprints.utils.subject_ids import live_of

        from apps.sandboxes.tasks import read_machine

        when = parse_datetime(checked_at or '')
        fresh_for = int(FRESH_FOR.total_seconds())
        if (when is None or timezone.now() - when > FRESH_FOR) and cache.add(f'sandbox:asked:{subject.pk}', True, fresh_for):
            read_machine.delay(**live_of(subject))

    def after_edit(self, subject: Any) -> None:
        """Read the tree a moment after an edit, once for every edit until then. Its tree alone: where it stands
        against GitHub does not move until the reply commits and pushes, which is read after the reply."""
        from apps.sprints.utils.subject_ids import live_of

        from apps.sandboxes.tasks import read_machine

        if cache.add(f'sandbox:edited:{subject.pk}', True, AFTER_EDIT_SECONDS):
            read_machine.apply_async(kwargs={**live_of(subject), 'tree_only': True}, countdown=AFTER_EDIT_SECONDS)

    @staticmethod
    def read(task: Any, *, tree_only: bool = False) -> None:
        """On the worker: everything at once, each sent to the page as it is read; or the tree alone."""
        from apps.sandboxes.services.branch_sync import BranchSync
        from apps.sandboxes.services.sandbox_code import SandboxCode

        if not tree_only:
            BranchSync().read(task)
        SandboxCode().read(task)
