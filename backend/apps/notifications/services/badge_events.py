"""`BadgeEvents`: tells open tabs that a project's sidebar badges count something new, so they read again."""

from __future__ import annotations

from apps.realtime_v2.bus import RealtimeBus

__all__ = ['BadgeEvents']


class BadgeEvents:
    @staticmethod
    def project(project_id) -> None:
        """A count everyone on the project sees changed: its sprints, docs or notes."""
        if project_id:
            RealtimeBus.badges.publish(project_id, 'changed')

    @staticmethod
    def person(user_id, project_id) -> None:
        """A count only this person sees changed: their meetings, their reviews, the docs they read."""
        if user_id and project_id:
            RealtimeBus.badges.publish_to_user(user_id, 'changed', project_id=str(project_id))
