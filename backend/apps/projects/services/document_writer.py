"""`DocumentWriter` — a person saving an artifact: they become its author, and have read what they wrote."""

from __future__ import annotations

from typing import Any

from django.db import transaction
from rest_framework.serializers import Serializer

__all__ = ['DocumentWriter']


class DocumentWriter:
    """One step, so the news of the save goes out with it read and the writer's page does not read it again as unread.
    An edit keeps its `kind`, which could collide with another one-per-project kind, and its `format`, whose shape the
    content is in."""

    @staticmethod
    def create(serializer: Serializer, user: Any, **fields: Any) -> Any:
        return DocumentWriter._save(serializer, user, **fields)

    @staticmethod
    def update(serializer: Serializer, user: Any) -> Any:
        document = serializer.instance
        return DocumentWriter._save(serializer, user, kind=document.kind, format=document.format)

    @staticmethod
    def _save(serializer: Serializer, user: Any, **fields: Any) -> Any:
        with transaction.atomic():
            document = serializer.save(created_by_user=user, created_by_agent_slug='', **fields)
            document.mark_read(user)
        return document
