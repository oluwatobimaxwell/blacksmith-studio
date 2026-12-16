__all__ = ['UnknownAgentError']


class UnknownAgentError(LookupError):
    """No registered agent has the slug."""
