"""What every workspace dashboard means by the same words."""

from datetime import timedelta

#: An invite nobody has accepted after this long needs a nudge.
STALE_INVITE_AFTER = timedelta(days=3)

#: The most rows a dashboard list carries; its count covers everyone, and
#: "View all" opens the rest.
LIST_LIMIT = 5
