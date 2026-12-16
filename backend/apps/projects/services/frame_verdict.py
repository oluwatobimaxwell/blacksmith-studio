from enum import Enum

__all__ = ['FrameVerdict']


class FrameVerdict(str, Enum):
    """Whether a site lets the team app show it in a frame; `unknown` when it could not be asked."""

    ALLOWED = 'allowed'
    REFUSED = 'refused'
    UNKNOWN = 'unknown'
