__all__ = ['AccountDeletionError']

from utils.refusal import Refusal


class AccountDeletionError(Refusal):
    """Why the deletion was not set; the sentence is for the person asking."""
