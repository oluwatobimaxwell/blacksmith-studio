from __future__ import annotations

from apps.previews.services.errors.preview_host_error import PreviewHostError

__all__ = ['PreviewHostBusy']


class PreviewHostBusy(PreviewHostError):
    """Building as many as it may at once, or no room on the node for
    another running preview. Ask again shortly."""

    #: `at_capacity`: every builder is busy. `no_room`: the node is full.
    REASONS = ('at_capacity', 'no_room')
