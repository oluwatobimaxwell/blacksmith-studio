"""A session's grants kept alive while the developer is still talking to it."""

from __future__ import annotations

from datetime import timedelta

from django.test import TestCase
from django.utils import timezone

from apps.sandboxes.enums import SandboxState
from apps.sandboxes.models import GitGrant, Sandbox
from apps.sandboxes.services.git_gate import GitGrants
from apps.sandboxes.services.session_grants import SessionGrants
from apps.sandboxes.__tests__._factories import seed_task


class SessionGrantsTests(TestCase):
    def setUp(self) -> None:
        self.task = seed_task()
        self.sandbox = Sandbox.objects.create(project=self.task.sprint.project, task=self.task, state=SandboxState.READY)

    def test_should_give_a_live_grant_another_lifetime(self) -> None:
        grant = GitGrants().open(sandbox=self.sandbox, branch='feat/x').grant
        GitGrant.objects.filter(pk=grant.pk).update(expires_at=timezone.now() + timedelta(minutes=5))

        kept = SessionGrants().keep_alive(self.task)

        grant.refresh_from_db()
        self.assertEqual(kept, 1)
        self.assertGreater(grant.expires_at, timezone.now() + timedelta(hours=1, minutes=55))

    def test_should_leave_revoked_and_lapsed_grants_as_they_are(self) -> None:
        revoked = GitGrants().open(sandbox=self.sandbox, branch='feat/x').grant
        lapsed = GitGrants().open(sandbox=self.sandbox, branch='feat/x').grant
        GitGrant.objects.filter(pk=revoked.pk).update(revoked_at=timezone.now())
        GitGrant.objects.filter(pk=lapsed.pk).update(expires_at=timezone.now() - timedelta(minutes=1))

        self.assertEqual(SessionGrants().keep_alive(self.task), 0)
