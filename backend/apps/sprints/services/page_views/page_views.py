"""`PageViews` — every kind of page a chat message can be sent from, by its kind: each app registers its own."""

from __future__ import annotations

import re
from typing import Any, ClassVar

from rest_framework import serializers

from apps.sprints.services.page_views.page_view import PageView

__all__ = ['PageViews']

#: A command the message starts with (`/plan`, a skill's): it stays first, for the session to find it there.
_COMMAND = re.compile(r'^/[a-z0-9][a-z0-9-]*(?=\s|$)')


class PageViews:
    _kinds: ClassVar[dict[str, PageView]] = {}

    @classmethod
    def register(cls, page: PageView) -> None:
        cls._kinds[page.kind] = page

    @classmethod
    def validate(cls, view: dict[str, Any]) -> dict[str, Any]:
        """As a message keeps it: its kind, then the fields its kind checks, ids as text."""
        page = cls._kinds.get(str(view.get('kind') or ''))
        if page is None:
            raise serializers.ValidationError(f'kind must be one of: {", ".join(sorted(cls._kinds))}.')
        checked = page.serializer(data=view)
        checked.is_valid(raise_exception=True)
        return {'kind': page.kind, **{key: str(value) for key, value in checked.validated_data.items()}}

    @classmethod
    def spoken(cls, project: Any, view: dict[str, Any], body: str) -> str:
        """The message with a note of where it was sent from before it, when its view says anything: after the
        command it starts with, when it starts with one."""
        page = cls._kinds.get(str((view or {}).get('kind') or ''))
        note = page.note(project, view) if page else ''
        if not note:
            return body
        command = _COMMAND.match(body)
        if command is None:
            return f'({note})\n\n{body}'
        return f'{command.group(0)} ({note})\n\n{body[command.end():].lstrip()}'

    @classmethod
    def environment(cls, view: dict[str, Any] | None) -> str:
        page = cls._kinds.get(str((view or {}).get('kind') or ''))
        return page.environment(view) if page else ''
