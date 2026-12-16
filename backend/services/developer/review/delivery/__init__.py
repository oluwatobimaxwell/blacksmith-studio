"""How a finished review reaches a person.

The review itself is one artifact on GitHub. Everything here is a
different surface the same fact has to appear on, because an
apprentice who pushed and closed the tab is not watching any of them.

  summary.py     ReviewSummary   — the review, in the terms a person reads
  outcome.py     ReviewOutcome   — the fan-out, in order
  presence.py    ReviewPresence  — who is being reviewed right now
  broadcast.py   ReviewBroadcast — the banner, up and down
  ReviewProgress  — each step, kept and sent (from
                   `services.developer.progress`, shared with the
                   implementation run)
  commentary.py  TaskCommentary  — the mirror in the task thread
  notifier.py    ReviewNotifier  — the notification
"""

from .broadcast import ReviewBroadcast
from .commentary import TaskCommentary
from .notifier import ReviewNotifier
from .outcome import ReviewOutcome
from .presence import ReviewPresence
from services.developer.progress import ReviewProgress, ReviewTrail, TrailStep
from .summary import ReviewSummary


__all__ = [
    'ReviewBroadcast',
    'ReviewNotifier',
    'ReviewOutcome',
    'ReviewPresence',
    'ReviewProgress',
    'ReviewSummary',
    'ReviewTrail',
    'TaskCommentary',
    'TrailStep',
]
