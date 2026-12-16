"""Take GitHub credentials out of every checkout's `.git/config`.

Checkouts cloned before `RemoteAuth` store `origin` with a token in it,
and every sandbox can read every checkout. A checkout loses its token
the next time it is refreshed; this does it now for all of them. Safe
to run again: a clean checkout is left alone.

Run it where the checkouts are writable, the codebase explorer:

    python manage.py forget_checkout_credentials
"""

from __future__ import annotations

from django.core.management.base import BaseCommand

from services.developer import ProjectSandboxDev
from services.developer.github.repository import GitError, Repository


class Command(BaseCommand):
    help = "Remove GitHub credentials from every project checkout's origin URL."

    def handle(self, *args, **options) -> None:
        root = ProjectSandboxDev.ROOT
        if not root.is_dir():
            self.stdout.write(f'No checkouts at {root}.')
            return
        cleaned = failed = 0
        for checkout in sorted(root.iterdir()):
            repo = Repository(checkout)
            if not checkout.is_dir() or not repo.exists:
                continue
            try:
                cleaned += repo.forget_credential()
            except GitError as exc:
                failed += 1
                self.stderr.write(f'{checkout.name}: {exc}')
        self.stdout.write(f'Cleaned {cleaned} checkout(s); {failed} failed.')
