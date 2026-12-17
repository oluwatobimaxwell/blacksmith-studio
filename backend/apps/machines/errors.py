"""What the machines app refuses, in a sentence for the person who asked."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['MachineRefused']


class MachineRefused(Refusal):
    """Why a server could not be added or removed now."""
