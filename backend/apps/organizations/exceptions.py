"""Organisation-level refusals."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['TeamRoleRefused', 'DisciplineRefused', 'InviteNotPending', 'WorkspaceSetupRequired']


class WorkspaceSetupRequired(Exception):
    """The user has no workspace yet: they signed up but haven't set one
    up, and no invite put them in one. A 409 with
    `code='workspace_setup_required'`, which sends the app to setup."""

    DETAIL = 'Set up your workspace first.'


class TeamRoleRefused(Exception):
    """A role a team workspace does not give, or one this person may not
    give or take away. Its message is a sentence for the reader."""


class DisciplineRefused(Exception):
    """A change to a workspace's disciplines that cannot be made: a name already taken, a focus that is no focus, or the
    fallback discipline hidden. Its message is a sentence for the reader."""


class InviteNotPending(Refusal):
    """Projects wait only on an invite nobody has accepted yet; a member is put on a project directly."""
