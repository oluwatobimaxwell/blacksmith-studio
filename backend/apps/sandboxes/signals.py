"""What the rest of the app may want to hear about a sandbox."""

from django.dispatch import Signal

__all__ = ['sandbox_freed']

#: A machine may be free: a sandbox's container is gone, or the last work on a kept one ended, so a full node may take
#: it for something waiting. Sent with `sandbox`, the row, once the change commits.
sandbox_freed = Signal()
