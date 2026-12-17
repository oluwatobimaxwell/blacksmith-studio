__all__ = ['UnknownAgentError']

from utils.refusal import Refusal


class UnknownAgentError(Refusal, LookupError):
    """No registered agent has the slug."""
