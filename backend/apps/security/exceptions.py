"""What a scan fails with."""

from __future__ import annotations

from utils.refusal import Refusal

__all__ = ['FixTicketRefused', 'ScannerBusy', 'ScannerError']


class ScannerError(Exception):
    """A step of the scan could not be done. The message is for the project's people."""


class FixTicketRefused(Refusal):
    """A fix ticket could not be written. The message is for the reader."""


class ScannerBusy(Exception):
    """No machine had room to scan on: not a fault, so the scan waits and asks again rather than failing."""
