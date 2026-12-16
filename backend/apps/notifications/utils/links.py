"""Helpers to build FE app URLs that show up in email CTAs.

The dispatcher / handlers shouldn't reach into Django settings to
piece together hrefs by hand. Centralising lets us swap routes once
the FE renames them.

Project-scoped links live in `ProjectUrls` (`project_urls.py`), which
picks the app a project lives in from the project itself. This module
keeps the rest: a workspace's links, on the app it is used in, and the
account's own, on the main app (`FRONTEND_URL`)."""

from __future__ import annotations

from typing import Any, Mapping
from urllib.parse import urlparse, urlunparse

from utils.url_path import join_url


def workspace_id_for(
    project: Any = None,
    context: Mapping[str, Any] | None = None,
) -> str:
    """Resolve the workspace id for a project-scoped URL.

    Reads (in order) the loaded project's `organization_id` and the
    context's `workspace_id`. Callsites are expected to plant one of
    the two — `project_notification_context` does it automatically —
    so this helper is a pure dict/attr lookup with no runtime DB
    access."""
    org_id = getattr(project, 'organization_id', None) if project else None
    if org_id:
        return str(org_id)
    if context is None:
        return ''
    return str(context.get('workspace_id') or '')


def app_base() -> str:
    """The main app, where the account's own pages live."""
    from apps.organizations.workspace import Workspace

    return Workspace.main_app_url()


def _app_url(*segments: str, trailing_slash: bool = False) -> str:
    return join_url(app_base(), *segments, trailing_slash=trailing_slash)


def notifications_inbox_url() -> str:
    """Workspace-wide notifications inbox — destination for digests
    and any handler whose target isn't tied to a single project."""
    return _app_url('notifications')


def resume_report_url() -> str:
    """Their profile on its resume tab, with the report of the interview that verified it."""
    return f"{_app_url('portfolio')}?tab=resume"


def repair_action_url(url: str, context: Mapping[str, Any] | None) -> str:
    """Slot the workspace segment into a stored `action_url` that was
    baked without one.

    Legacy receipts still hold URLs shaped `{base}/projects/<project>/…`
    from before the workspace segment was mandatory. The one-shot
    backfill migration populates `context.workspace_id` on those rows;
    this helper reads that key and prepends `/{workspace}` on read so
    the FE sees canonical URLs immediately, without rewriting the
    stored `action_url`. URLs that already carry the workspace segment
    (or don't start with `/projects/`) pass through untouched."""
    if not url:
        return url
    try:
        parsed = urlparse(url)
    except ValueError:
        return url
    if not parsed.path.startswith('/projects/'):
        return url
    workspace_id = workspace_id_for(context=context)
    if not workspace_id:
        return url
    return urlunparse(parsed._replace(path=f'/{workspace_id}{parsed.path}'))
