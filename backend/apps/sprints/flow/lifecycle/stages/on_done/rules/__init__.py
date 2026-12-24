"""What a ticket needs to enter Done, one rule per file."""

from .done_checks import DoneChecks
from .pull_request_merged import PullRequestMerged

__all__ = ['DoneChecks', 'PullRequestMerged']
