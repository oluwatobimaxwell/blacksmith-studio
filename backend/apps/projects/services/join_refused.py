__all__ = ['JoinRefused']


class JoinRefused(Exception):
    """Someone can't finish joining a project, with a sentence they can read saying why."""
