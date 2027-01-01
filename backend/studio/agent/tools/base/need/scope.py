"""`Scope` — what a studio tool's context has in it, each question a need is checked with."""

from __future__ import annotations

from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from studio.agent.tools.base.studio_context import StudioContext

__all__ = ['Scope']


class Scope:
    @staticmethod
    def has_project(ctx: StudioContext) -> bool:
        return ctx.project is not None

    @staticmethod
    def has_ticket(ctx: StudioContext) -> bool:
        return ctx.ticket is not None

    @staticmethod
    def has_subject(ctx: StudioContext) -> bool:
        return ctx.subject is not None

    @staticmethod
    def has_repository(ctx: StudioContext) -> bool:
        return bool(getattr(ctx.project, 'repo_full_name', ''))

    @staticmethod
    def has_pull_request(ctx: StudioContext) -> bool:
        return ctx.task is not None and ctx.task.linked_pull_request is not None
