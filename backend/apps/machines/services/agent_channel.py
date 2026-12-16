"""`AgentChannel` — where we reach a linked machine's runner: the channel group its connection listens on."""

from __future__ import annotations

from typing import Any

from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer

__all__ = ['AgentChannel']


class AgentChannel:
    @staticmethod
    def group(machine_id: Any) -> str:
        return f'machine-{machine_id}'

    @classmethod
    def send(cls, machine_id: Any, event: dict) -> None:
        """`event` to its connection, which handles it by its `type`; nothing when there is no channel layer."""
        layer = get_channel_layer()
        if layer is not None:
            async_to_sync(layer.group_send)(cls.group(machine_id), event)
