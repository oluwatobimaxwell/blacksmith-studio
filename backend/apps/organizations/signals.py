"""Signals for the organizations app.

Signup creates no workspace: a new user sets one up, or an invite puts
them in one (see `OrganizationService.create_workspace`).
"""

from __future__ import annotations

from django.dispatch import Signal

#: Sent inside the accept transaction. `invite` is the row the token
#: was on; `enrollment` is the row the person now holds, which is a
#: different, older row when they had been in the workspace before.
enrollment_accepted = Signal()

#: Sent with `enrollment` when someone leaves a workspace, inside the
#: transaction that takes their access.
enrollment_ended = Signal()

#: Sent with `enrollment` when a lapsed invite is sent again, before its
#: email goes out.
invite_renewed = Signal()
