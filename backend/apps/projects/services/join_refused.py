__all__ = ['JoinRefused']

from utils.refusal import Refusal


class JoinRefused(Refusal):
    """Someone can't finish joining a project, with a sentence they can read saying why."""
