"""The old per-project socket's group name, for the events still on it."""

from __future__ import annotations

from typing import Any

from apps.realtime.streams import Stream


def project_group_name(project_id: Any) -> str:
    """Kept as the one name other apps already import. The naming
    itself now lives in `Stream`."""
    return Stream.PROJECT.group(project_id)
