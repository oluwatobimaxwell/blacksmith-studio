"""Reviewing the pull request a task produced, and answering the
thread it starts.

Internal to the developer — reached through `ProjectSandboxDev`, which
makes the checkout current first. The names here are exported for the
sandbox's own use and for tests, not for callers.

  reviewer.py   CodeReviewer — takes a task and a directory
  result.py     ReviewPass — the four ways a pass can end
  prompt.py     the review instruction, including the ticket
  findings.py   the JSON shape Claude Code is held to
  severity.py   low / medium / high / critical — ordering is load-bearing
  publisher.py  findings shaped into what GitHub will accept
  verdict.py    what we call the outcome, which GitHub may not agree with
  config.py     the two knobs left

  rounds/       the durable record every gate reads
  prior/        what was said last time, and what has moved since
  delivery/     how a finished review reaches a person
  replies/      the pull request conversation
"""

from .config import ReviewConfig
from .findings import Finding, FindingsResponse
from .publisher import Publisher, Review
from .result import ReviewPass
from .ground import ReviewGround, ReviewStand, WorktreeGround
from .reviewer import CodeReviewer
from .severity import Severity
from .verdict import Verdict

__all__ = [
    'ReviewGround',
    'ReviewStand',
    'WorktreeGround',
    'CodeReviewer',
    'Finding',
    'FindingsResponse',
    'Publisher',
    'Review',
    'ReviewConfig',
    'ReviewPass',
    'Severity',
    'Verdict',
]
