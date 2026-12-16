"""`MemberActivityStamp` — when a member last did something here.

The dashboard's quiet count used to be read off the member's most
recent LLM call, on the theory that talking to an agent is the step
under everything else. It is not. Someone can push commits, open a
pull request, answer a review and move their ticket to done without an
agent hearing a word of it, and read as quiet all week — while anyone
holding an open ticket was summarised nightly by the EM, which billed
a call to *them* and made them look busy having done nothing.

So the signals are written where they happen, each by the code that
already knows the work was real:

  - a ticket moved, assigned, created                 `record_event`
  - a pull request opened, pushed to, merged          the webhook
  - a reply to a review                               the webhook
  - a comment on a ticket                             `CommentService`
  - anything they typed to an agent or a teammate     `Message.save`
  - a call they sat on                                the call's end

Monotonic on purpose: a webhook arriving late carries an older
timestamp than the row already holds, and "last active" must not walk
backwards because GitHub redelivered something.

Scoped by organisation, because that is the question the roster asks.
Work on a project of their own is real work and none of this
organisation's business, so it stamps nothing here.

The same moment is also stamped on the member's `ProjectMembership`
when the project is known, so a program can measure days spent on the
project itself rather than anywhere in the workspace.
"""

from __future__ import annotations

import logging

from django.db.models import Q
from django.utils import timezone

from apps.organizations.models import Enrollment

__all__ = ['MemberActivityStamp']

logger = logging.getLogger('apps.organizations.activity')


class MemberActivityStamp:
    def record(
        self, *, user=None, organization=None, project=None, at=None,
    ) -> None:
        """Mark `user` active in `organization` (or in `project`'s) as
        of `at`, defaulting to now.

        Never raises. Every caller is in the middle of doing the work
        this describes, and a failed watermark must not cost somebody
        their transition.
        """
        try:
            self._stamp(user, organization, project, at)
        except Exception:  # noqa: BLE001 — never block the work itself
            logger.exception('could not stamp member activity')

    @staticmethod
    def _stamp(user, organization, project, at) -> None:
        user_id = getattr(user, 'pk', user)
        if user_id is None:
            return

        moment = at or timezone.now()
        project_id = getattr(project, 'pk', project)
        if project_id is not None:
            from apps.projects.models import ProjectMembership

            ProjectMembership.objects.filter(
                project_id=project_id, user_id=user_id,
            ).filter(
                Q(last_active_at__isnull=True) | Q(last_active_at__lt=moment),
            ).update(last_active_at=moment)

        org_id = getattr(organization, 'pk', organization)
        if org_id is None and project is not None:
            org_id = getattr(project, 'organization_id', None)
        if org_id is None:
            return

        Enrollment.objects.filter(
            organization_id=org_id, user_id=user_id,
        ).filter(
            Q(last_active_at__isnull=True) | Q(last_active_at__lt=moment),
        ).update(last_active_at=moment)
