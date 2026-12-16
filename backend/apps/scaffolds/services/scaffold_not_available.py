__all__ = ['ScaffoldNotAvailable']


class ScaffoldNotAvailable(Exception):
    """The scaffold cannot be asked for, and the caller can do
    something about it."""
