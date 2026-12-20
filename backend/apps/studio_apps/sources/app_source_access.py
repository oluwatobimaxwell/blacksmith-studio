"""`AppSourceAccess` — who may see and change an app's source kept in Studio."""

from __future__ import annotations

from typing import Any

from apps.studio_apps.models import App
from apps.studio_apps.services.developer_workspaces import DeveloperWorkspaces

__all__ = ['AppSourceAccess']


class AppSourceAccess:
    @staticmethod
    def refusal(user: Any, app: App | None) -> str | None:
        """Why `user` may not reach `app`'s source, or None when they may: it must be a workspace's own app, and they
        must manage that workspace's apps."""
        if app is None or app.is_built_in or app.publisher is None:
            return "This app's code is not kept in Studio."
        if not AppSourceAccess.may_change(user, app.publisher):
            return "Only owners and admins can change an app's code."
        return None

    @staticmethod
    def may_change(user: Any, workspace: Any) -> bool:
        """Whether `user` may change the code of `workspace`'s own apps: one of its owners or admins."""
        return DeveloperWorkspaces(user).manages(workspace)
