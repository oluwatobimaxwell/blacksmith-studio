"""Flow ticket notices. Importing this package registers each handler."""

from . import (  # noqa: F401
    intent_ready,
    needs_you,
    ready_to_merge,
    spec_ready,
    ticket_in_maintain,
    ticket_shipped,
    wait_ended,
)
