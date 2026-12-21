"""`AppBuildFailed` — an app's save could not be built to publish, for a reason that may pass: said for the admin, the
cause logged."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['AppBuildFailed']


class AppBuildFailed(Refusal):
    pass
