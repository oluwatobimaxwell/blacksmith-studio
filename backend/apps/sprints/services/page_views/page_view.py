"""`PageView` — one kind of page a chat message can be sent from: how its view is checked, what the teammate is told
of it, and the environment it points the teammate's deployment tools at."""

from __future__ import annotations

from typing import Any, ClassVar

from rest_framework import serializers

__all__ = ['PageView']


class PageView:
    """A kind registers one subclass with `PageViews`, from its own app. A view is `{'kind': kind, ...}`, the rest
    of it as `serializer` checks it."""

    kind: ClassVar[str]
    #: Checks the view's fields; a page that names nothing more than its kind keeps this one, which takes none.
    serializer: ClassVar[type[serializers.Serializer]] = serializers.Serializer

    def note(self, project: Any, view: dict[str, Any]) -> str:
        """Where the developer is, in a sentence or two; '' when the view names nothing of the project."""
        raise NotImplementedError

    def environment(self, view: dict[str, Any]) -> str:
        """The environment the view is about, by its id, for the deployment tools to act on; '' for none."""
        return ''
